-- Citas agendadas a mano: el servicio se escribe libre, sin elegirlo de la lista.
alter table appointments alter column service_id drop not null;
alter table appointments add column if not exists description text;
