// Mensajes de WhatsApp listos para enviar con un botón (api.whatsapp.com), sin costo.
// Funciones puras: reciben los datos y devuelven el texto.
// Los mensajes van cortos: los detalles (sellos, regalo, vigencia) vienen en la imagen del link.

const first = (name: string) => name.trim().split(/\s+/)[0];

export function welcomeMessage(p: { name: string; salon: string; cardUrl: string; loyaltyTarget: number; cashbackPercent: number }) {
  return [
    `¡Hola ${first(p.name)}! 💅✨`,
    ``,
    `Bienvenida a *${p.salon}*. Ya tienes tus tarjetas de fidelidad 💖`,
    ``,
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
    `Respóndeme con el día y la hora que te acomoden y te aparto tu lugar 📅`,
    ``,
    p.cardUrl,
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
    p.giftUrl,
    ``,
    `Escríbenos para agendar tu cita. ¡Te esperamos! 💕`,
  ].join("\n");
}

/**
 * Link de WhatsApp que abre el chat con el mensaje escrito.
 * Usa api.whatsapp.com/send y no wa.me: la redirección de wa.me rompe los emojis (salen como "�").
 */
export function waLink(phone: string, text: string) {
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
}
