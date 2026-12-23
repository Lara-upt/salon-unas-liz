// Mensajes de WhatsApp listos para enviar con un botón (wa.me), sin costo.
// Funciones puras: reciben los datos y devuelven el texto.

const first = (name: string) => name.trim().split(/\s+/)[0];

export function welcomeMessage(p: { name: string; salon: string; cardUrl: string; loyaltyTarget: number; cashbackPercent: number }) {
  return [
    `¡Hola ${first(p.name)}! 💅✨`,
    ``,
    `Bienvenida a *${p.salon}*. Ya tienes tus tarjetas de fidelidad 💖`,
    ``,
    `💅 Tarjeta de fidelidad en manicura`,
    `🌸 Tarjeta de fidelidad en pedicura`,
    `🎁 Cada visita suma un sello y tu ${p.loyaltyTarget}ª es *GRATIS*`,
    ``,
    `Aquí puedes ver tus sellos cuando quieras 👇`,
    p.cardUrl,
    ``,
    `¡Gracias por consentirte con nosotras! 💕`,
  ].join("\n");
}

export function appointmentReminderMessage(p: { name: string; salon: string; service: string; when: string }) {
  return [
    `¡Hola ${first(p.name)}! 💅`,
    ``,
    `Te recordamos tu cita en *${p.salon}* ✨`,
    ``,
    `📅 ${p.when}`,
    `💖 ${p.service}`,
    ``,
    `¿Nos confirmas tu asistencia? Responde *SÍ* para confirmar o escríbenos si necesitas cambiarla 🌸`,
    ``,
    `¡Te esperamos! 💕`,
  ].join("\n");
}

export function maintenanceMessage(p: { name: string; salon: string; service: string; days: number; cardUrl: string; stampsLeft: number }) {
  return [
    `¡Hola ${first(p.name)}! 💅✨`,
    ``,
    `Ya pasaron ${p.days} días desde tu ${p.service.toLowerCase()} y es momento del *mantenimiento* para que tus uñas sigan perfectas 💖`,
    ``,
    p.stampsLeft > 0
      ? `🌸 Te ${p.stampsLeft === 1 ? "falta solo 1 sello" : `faltan ${p.stampsLeft} sellos`} para tu manicura GRATIS 🎁`
      : `🎁 ¡Tu próxima manicura es GRATIS!`,
    ``,
    `Respóndeme con el día y la hora que te acomoden y te aparto tu lugar 📅`,
    ``,
    `Tu tarjeta 👉 ${p.cardUrl}`,
  ].join("\n");
}

export function birthdayMessage(p: { name: string; salon: string; url?: string }) {
  return [
    `🎉🎂 ¡Feliz cumpleaños, ${first(p.name)}! 🎂🎉`,
    ``,
    `Todo el equipo de *${p.salon}* te desea un día lleno de amor, risas y mucho brillo ✨💖`,
    ``,
    `Gracias por dejarnos consentirte. Ven a celebrar con unas uñas preciosas 💅🌸`,
    ...(p.url ? [``, `Tu tarjeta 👉 ${p.url}`] : []),
    ``,
    `¡Te queremos! 💕`,
  ].join("\n");
}

export function giftMessage(p: { recipient: string; buyer: string; salon: string; description: string; until: string; giftUrl: string; note?: string | null }) {
  return [
    `🎁✨ ¡Hola ${first(p.recipient)}! ✨🎁`,
    ``,
    `*${p.buyer}* te regaló un momento para consentirte en *${p.salon}* 💅💖`,
    ``,
    `🌸 Tu regalo: *${p.description}*`,
    `📅 Válido hasta el ${p.until}`,
    ...(p.note ? [``, `💌 "${p.note}"`] : []),
    ``,
    `Mira tu regalo aquí 👇`,
    p.giftUrl,
    ``,
    `Escríbenos para agendar tu cita. ¡Te esperamos! 💕`,
  ].join("\n");
}

/** Link de WhatsApp que abre el chat con el mensaje escrito. */
export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
