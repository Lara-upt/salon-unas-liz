-- Segunda tarjeta de sellos: solo para citas de manicura.
alter table clients add column if not exists manicure_stamps int not null default 0 check (manicure_stamps >= 0);
alter table settings add column if not exists manicure_target int not null default 6 check (manicure_target between 2 and 20);

-- Pone un sello de manicura (o canjea la gratis) en una sola transacción.
-- Si viene de la agenda, marca esa cita como atendida.
create or replace function stamp_manicure(p_client_id uuid, p_appointment_id uuid default null) returns jsonb
language plpgsql as $$
declare
  v_target int;
  v_stamps int;
  v_free boolean;
begin
  select manicure_target into v_target from settings where id = 1;
  select manicure_stamps into v_stamps from clients where id = p_client_id for update;
  if not found then raise exception 'Clienta no encontrada'; end if;
  v_free := v_stamps >= v_target - 1;
  update clients set manicure_stamps = case when v_free then 0 else v_stamps + 1 end where id = p_client_id;
  if p_appointment_id is not null then
    update appointments set status = 'done' where id = p_appointment_id and client_id = p_client_id and status = 'booked';
  end if;
  return jsonb_build_object('free', v_free, 'stamps', case when v_free then 0 else v_stamps + 1 end, 'target', v_target);
end $$;

-- Las funciones solo las llama el servidor (service role), nunca el público.
revoke execute on function stamp_manicure(uuid, uuid) from public;
revoke execute on function register_visit(jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function stamp_manicure(uuid, uuid), register_visit(jsonb) from anon, authenticated';
  end if;
end $$;
