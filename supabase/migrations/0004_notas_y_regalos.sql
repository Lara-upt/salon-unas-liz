-- Lo que la manicurista escribe que hizo en cada visita.
alter table visits add column if not exists notes text;

-- Gift cards: el regalo se escribe libre, el monto es opcional y se guarda cuándo se envió por WhatsApp.
alter table gift_cards add column if not exists description text;
alter table gift_cards add column if not exists whatsapp_sent_at timestamptz;
alter table gift_cards drop constraint if exists gift_cards_amount_cents_check;
alter table gift_cards add constraint gift_cards_amount_cents_check check (amount_cents >= 0);
