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
