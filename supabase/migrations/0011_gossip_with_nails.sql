-- Nuevo nombre del salón (también se puede cambiar en Ajustes).
alter table settings alter column salon_name set default 'Gossip with Nails';
update settings set salon_name = 'Gossip with Nails' where salon_name = 'Uñas Liz';
