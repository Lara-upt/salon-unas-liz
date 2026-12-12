-- Cumpleaños y origen del registro de cada clienta.
alter table clients add column if not exists birthday date;
alter table clients add column if not exists birthday_greeted_year int;
alter table clients add column if not exists source text not null default 'panel';
alter table clients add column if not exists welcome_sent_at timestamptz;
