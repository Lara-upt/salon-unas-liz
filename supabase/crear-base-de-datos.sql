-- Todo el esquema en un solo archivo, para pegarlo en el SQL Editor de Supabase (migraciones 0001 a 0007).
-- Esquema inicial del salón. Montos en centavos de peso (MXN).

create extension if not exists pgcrypto;

create table settings (
  id int primary key default 1 check (id = 1),
  cashback_percent numeric not null default 5,
  cashback_expiry_months int not null default 6,
  loyalty_target int not null default 6,
  gift_card_expiry_months int not null default 12,
  timezone text not null default 'America/Mexico_City',
  salon_name text not null default 'Uñas Liz'
);
insert into settings default values;

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_cents int not null check (price_cents >= 0),
  duration_min int not null default 60,
  maintenance_days int, -- días para recordar el mantenimiento (null = no recordar)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique, -- formato 52XXXXXXXXXX
  card_token text not null unique default encode(gen_random_bytes(12), 'hex'), -- link del QR
  loyalty_stamps int not null default 0,
  reminders_opt_out boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  service_id uuid references services(id),
  amount_cents int not null check (amount_cents > 0),
  balance_cents int not null check (balance_cents >= 0),
  buyer_name text not null,
  buyer_phone text,
  recipient_name text not null,
  recipient_phone text,
  message text,
  status text not null default 'active' check (status in ('active', 'redeemed', 'cancelled')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id),
  service_id uuid not null references services(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'booked' check (status in ('booked', 'done', 'cancelled', 'no_show')),
  source text not null default 'panel' check (source in ('panel', 'whatsapp')),
  google_event_id text,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on appointments (starts_at);

create table visits (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id),
  service_id uuid references services(id),
  appointment_id uuid references appointments(id),
  price_cents int not null,
  paid_cents int not null,
  gift_card_id uuid references gift_cards(id),
  gift_card_used_cents int not null default 0,
  cashback_used_cents int not null default 0,
  cashback_earned_cents int not null default 0,
  is_free_loyalty boolean not null default false,
  maintenance_reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on visits (client_id, created_at desc);

-- Cada visita pagada crea un "lote" de cashback con su propia fecha de vencimiento.
create table cashback_lots (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id),
  visit_id uuid references visits(id),
  amount_cents int not null,
  remaining_cents int not null check (remaining_cents >= 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on cashback_lots (client_id, expires_at);

-- Horario en que la dueña atiende (0 = domingo ... 6 = sábado), hora local del salón.
create table availability (
  id uuid primary key default gen_random_uuid(),
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time)
);

-- Historial de WhatsApp para dar contexto al asistente.
create table wa_messages (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  direction text not null check (direction in ('in', 'out')),
  body text not null,
  wa_message_id text unique,
  created_at timestamptz not null default now()
);
create index on wa_messages (phone, created_at desc);

-- Registra una visita en una sola transacción, con el plan ya calculado en la app
-- (src/lib/rules.ts). Bloquea a la clienta para evitar dobles registros.
create or replace function register_visit(p jsonb) returns uuid
language plpgsql as $$
declare
  v_visit_id uuid;
  v_client uuid := (p->>'client_id')::uuid;
  v_stamps int;
  lot jsonb;
  v_gift uuid := nullif(p->>'gift_card_id', '')::uuid;
  v_gift_used int := coalesce((p->>'gift_card_used_cents')::int, 0);
begin
  select loyalty_stamps into v_stamps from clients where id = v_client for update;
  if v_stamps is null then raise exception 'Clienta no encontrada'; end if;
  if v_stamps <> (p->>'expected_stamps')::int then
    raise exception 'Los sellos cambiaron, vuelve a intentar';
  end if;

  insert into visits (client_id, service_id, appointment_id, price_cents, paid_cents,
    gift_card_id, gift_card_used_cents, cashback_used_cents, cashback_earned_cents, is_free_loyalty)
  values (v_client, nullif(p->>'service_id', '')::uuid, nullif(p->>'appointment_id', '')::uuid,
    (p->>'price_cents')::int, (p->>'paid_cents')::int, v_gift, v_gift_used,
    (p->>'cashback_used_cents')::int, (p->>'cashback_earned_cents')::int, (p->>'is_free_loyalty')::boolean)
  returning id into v_visit_id;

  for lot in select * from jsonb_array_elements(coalesce(p->'cashback_consumption', '[]'::jsonb)) loop
    update cashback_lots set remaining_cents = remaining_cents - (lot->>'amountCents')::int
    where id = (lot->>'lotId')::uuid and client_id = v_client
      and remaining_cents >= (lot->>'amountCents')::int and expires_at > now();
    if not found then raise exception 'Saldo de cashback insuficiente'; end if;
  end loop;

  if (p->>'cashback_earned_cents')::int > 0 then
    insert into cashback_lots (client_id, visit_id, amount_cents, remaining_cents, expires_at)
    values (v_client, v_visit_id, (p->>'cashback_earned_cents')::int,
      (p->>'cashback_earned_cents')::int, (p->>'cashback_expires_at')::timestamptz);
  end if;

  if v_gift is not null and v_gift_used > 0 then
    update gift_cards set balance_cents = balance_cents - v_gift_used,
      status = case when balance_cents - v_gift_used = 0 then 'redeemed' else status end
    where id = v_gift and status = 'active' and balance_cents >= v_gift_used;
    if not found then raise exception 'La gift card no tiene saldo'; end if;
  end if;

  update clients set loyalty_stamps = (p->>'new_loyalty_stamps')::int where id = v_client;

  if nullif(p->>'appointment_id', '') is not null then
    update appointments set status = 'done' where id = (p->>'appointment_id')::uuid;
  end if;

  return v_visit_id;
end $$;

-- La app usa la service key desde el servidor; nadie accede directo desde el navegador.
alter table settings enable row level security;
alter table services enable row level security;
alter table clients enable row level security;
alter table gift_cards enable row level security;
alter table appointments enable row level security;
alter table visits enable row level security;
alter table cashback_lots enable row level security;
alter table availability enable row level security;
alter table wa_messages enable row level security;

-- Datos de ejemplo (la dueña los cambia desde el panel).
insert into services (name, price_cents, duration_min, maintenance_days) values
  ('Manicura clásica', 25000, 60, 14),
  ('Gelish manos', 30000, 75, 21),
  ('Uñas acrílicas', 50000, 120, 21),
  ('Pedicura', 35000, 75, 30);
insert into availability (weekday, start_time, end_time)
select d, '10:00', '19:00' from generate_series(1, 6) d;
-- Evita dos citas activas que se empalmen, aunque lleguen al mismo tiempo.
alter table appointments
  add constraint appointments_no_overlap
  exclude using gist (tstzrange(starts_at, ends_at) with &&)
  where (status = 'booked');
-- Cumpleaños y origen del registro de cada clienta.
alter table clients add column if not exists birthday date;
alter table clients add column if not exists birthday_greeted_year int;
alter table clients add column if not exists source text not null default 'panel';
alter table clients add column if not exists welcome_sent_at timestamptz;
-- Lo que la manicurista escribe que hizo en cada visita.
alter table visits add column if not exists notes text;

-- Gift cards: el regalo se escribe libre, el monto es opcional y se guarda cuándo se envió por WhatsApp.
alter table gift_cards add column if not exists description text;
alter table gift_cards add column if not exists whatsapp_sent_at timestamptz;
alter table gift_cards drop constraint if exists gift_cards_amount_cents_check;
alter table gift_cards add constraint gift_cards_amount_cents_check check (amount_cents >= 0);
-- Citas agendadas a mano: el servicio se escribe libre, sin elegirlo de la lista.
alter table appointments alter column service_id drop not null;
alter table appointments add column if not exists description text;
-- Número de WhatsApp del salón, para el botón "Escríbenos" de las clientas.
alter table settings add column if not exists whatsapp_phone text;
-- Registro de intentos para frenar ataques de fuerza bruta (login) y registros masivos (QR).
create table if not exists rate_limits (
  id bigint generated always as identity primary key,
  kind text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_limits_lookup on rate_limits (kind, key, created_at desc);
alter table rate_limits enable row level security;

-- Aceptación del aviso de privacidad.
alter table clients add column if not exists privacy_accepted_at timestamptz;
-- Contraseña del panel que la dueña puede cambiar desde Ajustes (se guarda cifrada con scrypt).
-- Si queda vacía, se usa la contraseña ADMIN_PASSWORD de Vercel.
alter table settings add column if not exists admin_password_hash text;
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
-- Nuevo nombre del salón (también se puede cambiar en Ajustes).
alter table settings alter column salon_name set default 'Gossip with Nails';
update settings set salon_name = 'Gossip with Nails' where salon_name = 'Uñas Liz';
-- Para saber qué avisos ya atendió la manicurista (y que el contador de Notificaciones baje).
alter table clients add column if not exists maintenance_reminded_at timestamptz;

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
