# Uñas Liz · sistema del salón

Aplicación web para el salón con:

- **Cashback**: 5 % de lo que paga cada clienta se guarda como saldo; vence a los 6 meses y se usa primero el que vence antes.
- **Tarjeta de fidelidad con QR, sin app**: cada visita pagada suma un sello y la 6ª cita es gratis (la gratis no genera cashback).
- **Gift cards**: la manicurista escribe qué se regala y hasta cuándo es válido; a quien lo recibe le llega por WhatsApp con su página de regalo. Se marca como usada desde el panel.
- **Asistente de WhatsApp con IA (Claude)**: contesta dudas, ofrece horarios libres, agenda y cancela citas, y consulta saldo y gift cards.
- **Agenda con Google Calendar**: las citas aparecen en el calendario de la dueña y lo que ella bloquee ahí no se ofrece.
- **Recordatorios automáticos**: un día antes de la cita y cuando toca el mantenimiento de las uñas.
- **QR del salón**: cartel imprimible (`/panel/qr`). La clienta lo escanea, escribe nombre, cumpleaños y WhatsApp, ve su tarjeta y le llega por WhatsApp. La manicurista ve los registros nuevos y los cumpleaños del mes en *Clientas*.
- **Panel para la dueña** (`/panel`): agenda, clientas, registrar visitas, gift cards y ajustes (horario, servicios, % de cashback, número de la cita gratis).

Los porcentajes y el número de citas se cambian desde **Panel → Ajustes**.

## Tecnología

Next.js 16 (Vercel) · Supabase (Postgres) · WhatsApp Cloud API de Meta · Claude (Anthropic) · Google Calendar API.

## Puesta en marcha

### 1. Base de datos (Supabase, gratis)
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor** ejecuta, en orden, los archivos de `supabase/migrations/`.
3. En **Project Settings → API** copia la URL y la `service_role` key.

### 2. Variables de entorno
Copia `.env.example` a `.env.local` (o cárgalas en Vercel) y llena:

| Variable | Qué es |
|---|---|
| `APP_URL` | Dirección pública, p. ej. `https://unas-liz.vercel.app` |
| `ADMIN_PASSWORD` | Contraseña del panel de la dueña |
| `SESSION_SECRET` | Cadena aleatoria de 32+ caracteres |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | De Supabase |
| `ANTHROPIC_API_KEY` | Llave de [platform.claude.com](https://platform.claude.com) para el asistente |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | De la app de Meta (paso 4) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_ID` | Paso 5 (opcional; sin esto la agenda usa solo las citas de la app) |
| `CRON_SECRET` | Cadena aleatoria; Vercel la usa para los recordatorios diarios |

### 3. Publicar en Vercel (gratis)
Importa el repositorio en [vercel.com](https://vercel.com), carga las variables y publica. `vercel.json` programa los recordatorios todos los días a las 10:00 (hora de CDMX).

### 4. WhatsApp (Meta)
1. En [developers.facebook.com](https://developers.facebook.com) crea una app de tipo **Business** y agrega **WhatsApp**.
2. Registra el número del salón. Meta permite seguir usando la app WhatsApp Business en el mismo número ("coexistencia").
3. Crea un token permanente (usuario del sistema) → `WHATSAPP_TOKEN`; copia el *Phone number ID* y el *App secret*.
4. En **Webhooks** usa `https://TU-DOMINIO/api/whatsapp`, el `WHATSAPP_VERIFY_TOKEN` que elegiste, y suscríbete a `messages`.
5. Crea estas plantillas de categoría **Utilidad** en idioma `es_MX`:
   - `recordatorio_cita`: `Hola {{1}} 💅 Te recordamos tu cita de {{2}} el {{3}} en Uñas Liz. Si no puedes venir, respóndenos por aquí.`
   - `recordatorio_mantenimiento`: `Hola {{1}} 💅 Ya toca el mantenimiento de tu {{2}}. Respóndenos para agendar tu cita. Para no recibir recordatorios escribe BAJA.`
   - `bienvenida`: `¡Hola {{1}}! 💅 Bienvenida a Uñas Liz. Aquí está tu tarjeta de fidelidad con tus sellos y tu cashback: {{2}}`
   - `regalo`: `¡Hola {{1}}! 🎁 {{2}} te regaló en Uñas Liz: {{3}}. Válido hasta el {{4}}. Mira tu regalo y agenda aquí: {{5}}`
   - `feliz_cumpleanos`: `¡Feliz cumpleaños, {{1}}! 🎂💅 Todo el equipo de Uñas Liz te desea un día precioso. Te esperamos para consentirte.`

### 5. Google Calendar (gratis)
1. Crea una cuenta de Google para el salón y su calendario.
2. En [console.cloud.google.com](https://console.cloud.google.com) activa **Google Calendar API**, crea una **cuenta de servicio** y descarga su llave JSON (`client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `private_key` → `GOOGLE_PRIVATE_KEY`).
3. En Google Calendar → configuración del calendario → **Compartir con personas**, agrega el correo de la cuenta de servicio con permiso **Hacer cambios en eventos**. El ID del calendario (o el correo del salón) va en `GOOGLE_CALENDAR_ID`.

Para bloquear un día o una hora, la dueña solo crea un evento en ese calendario.

## Uso diario
- **Al terminar una cita**: escanea con la cámara el QR de la clienta (o ábrela en *Clientas*) → *Registrar visita*. Ahí se aplican gift card y cashback, y se suma el sello.
- **Clienta nueva**: *Clientas → Nueva clienta*, luego *Enviarle su tarjeta por WhatsApp*.
- **Vender gift card**: *Gift cards → Vender*, luego *Enviar por WhatsApp*.

## Desarrollo
```bash
npm install
npm run dev        # http://localhost:3000
npx vitest run     # pruebas de reglas, horarios y base de datos
```
