-- Tarjetas de sellos de manicura y de pedicura (este archivo incluye lo de 0009, se puede correr solo).
alter table clients add column if not exists manicure_stamps int not null default 0 check (manicure_stamps >= 0);
alter table clients add column if not exists pedicure_stamps int not null default 0 check (pedicure_stamps >= 0);
alter table settings add column if not exists manicure_target int not null default 6 check (manicure_target between 2 and 20);
alter table settings add column if not exists pedicure_target int not null default 6 check (pedicure_target between 2 and 20);

-- Pone un sello (o canjea la gratis) en la tarjeta 'manicure' o 'pedicure', en una sola transacción.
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
  if p_appointment_id is not null then
    update appointments set status = 'done' where id = p_appointment_id and client_id = p_client_id and status = 'booked';
  end if;
  return jsonb_build_object('free', v_free, 'stamps', v_new, 'target', v_target);
end $$;

revoke execute on function stamp_card(uuid, text, uuid) from public;
revoke execute on function register_visit(jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function stamp_card(uuid, text, uuid), register_visit(jsonb) from anon, authenticated';
  end if;
end $$;
