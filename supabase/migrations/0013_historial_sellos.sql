-- Historial de sellos y canjes de las tarjetas de manicura y pedicura.
create table if not exists stamp_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  kind text not null check (kind in ('manicure', 'pedicure')),
  action text not null check (action in ('stamp', 'redeem')),
  stamps_after int not null,
  created_at timestamptz not null default now()
);
create index if not exists stamp_events_client_idx on stamp_events (client_id, created_at desc);
alter table stamp_events enable row level security;

-- Igual que antes, pero ahora deja anotado cada sello o canje.
create or replace function stamp_card(p_client_id uuid, p_kind text, p_appointment_id uuid default null) returns jsonb
language plpgsql as $$
declare
  v_target int;
  v_stamps int;
  v_free boolean;
  v_new int;
begin
  if p_kind not in ('manicure', 'pedicure') then raise exception 'Tarjeta desconocida'; end if;
  select case when p_kind = 'manicure' then manicure_target else pedicure_target end into v_target from settings where id = 1;
  select case when p_kind = 'manicure' then manicure_stamps else pedicure_stamps end into v_stamps
    from clients where id = p_client_id for update;
  if not found then raise exception 'Clienta no encontrada'; end if;
  v_free := v_stamps >= v_target - 1;
  v_new := case when v_free then 0 else v_stamps + 1 end;
  if p_kind = 'manicure' then
    update clients set manicure_stamps = v_new where id = p_client_id;
  else
    update clients set pedicure_stamps = v_new where id = p_client_id;
  end if;
  insert into stamp_events (client_id, kind, action, stamps_after)
    values (p_client_id, p_kind, case when v_free then 'redeem' else 'stamp' end, v_new);
  if p_appointment_id is not null then
    update appointments set status = 'done' where id = p_appointment_id and client_id = p_client_id and status = 'booked';
  end if;
  return jsonb_build_object('free', v_free, 'stamps', v_new, 'target', v_target);
end $$;

revoke execute on function stamp_card(uuid, text, uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function stamp_card(uuid, text, uuid) from anon, authenticated';
    execute 'revoke all on table stamp_events from anon, authenticated';
  end if;
end $$;
