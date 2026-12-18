-- Para saber qué avisos ya atendió la manicurista (y que el contador de Notificaciones baje).
alter table clients add column if not exists maintenance_reminded_at timestamptz;
