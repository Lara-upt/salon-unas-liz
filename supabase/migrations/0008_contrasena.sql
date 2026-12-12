-- Contraseña del panel que la dueña puede cambiar desde Ajustes (se guarda cifrada con scrypt).
-- Si queda vacía, se usa la contraseña ADMIN_PASSWORD de Vercel.
alter table settings add column if not exists admin_password_hash text;
