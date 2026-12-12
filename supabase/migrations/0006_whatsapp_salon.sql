-- Número de WhatsApp del salón, para el botón "Escríbenos" de las clientas.
alter table settings add column if not exists whatsapp_phone text;
