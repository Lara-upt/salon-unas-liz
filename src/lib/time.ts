// Utilidades de horario en la zona del salón y cálculo de horarios libres.
// Funciones puras para poder probarlas sin base de datos ni Google.

export type AvailabilityRule = { weekday: number; start_time: string; end_time: string };
export type Interval = { start: Date; end: Date };

/** Partes de fecha/hora de un instante en una zona horaria. */
export function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
    weekday: weekdays.indexOf(get("weekday")),
  };
}

/** Convierte una fecha y hora local del salón (p. ej. 2026-12-12 10:30) a un instante UTC. */
export function zonedToUtc(
  y: number,
  m: number,
  d: number,
  hh: number,
  mm: number,
  timeZone: string,
): Date {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Dos pasadas para cubrir cambios de horario.
  let ts = guess;
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(ts), timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    ts += guess - asUtc;
  }
  return new Date(ts);
}

/** "2026-12-12" en la zona del salón. */
export function localDateKey(date: Date, timeZone: string): string {
  const p = zonedParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/**
 * Horarios libres para un servicio de `durationMin` minutos entre `from` y `days` días después.
 * Respeta el horario de la dueña, lo ocupado (citas y su Google Calendar) y un margen mínimo
 * de anticipación. Los inicios van cada `stepMin` minutos.
 */
export function computeSlots(opts: {
  from: Date;
  days: number;
  durationMin: number;
  rules: AvailabilityRule[];
  busy: Interval[];
  timeZone: string;
  stepMin?: number;
  minNoticeMin?: number;
}): Date[] {
  const step = opts.stepMin ?? 30;
  const earliest = new Date(opts.from.getTime() + (opts.minNoticeMin ?? 120) * 60_000);
  const slots: Date[] = [];
  const start = zonedParts(opts.from, opts.timeZone);

  for (let i = 0; i < opts.days; i++) {
    // Mediodía local del día i, para obtener el día de la semana sin problemas de zona.
    const noon = zonedToUtc(start.year, start.month, start.day + i, 12, 0, opts.timeZone);
    const p = zonedParts(noon, opts.timeZone);
    for (const rule of opts.rules.filter((r) => r.weekday === p.weekday)) {
      const open = toMinutes(rule.start_time);
      const close = toMinutes(rule.end_time);
      for (let t = open; t + opts.durationMin <= close; t += step) {
        const s = zonedToUtc(p.year, p.month, p.day, Math.floor(t / 60), t % 60, opts.timeZone);
        const e = new Date(s.getTime() + opts.durationMin * 60_000);
        if (s < earliest) continue;
        if (opts.busy.some((b) => overlaps({ start: s, end: e }, b))) continue;
        slots.push(s);
      }
    }
  }
  return slots.sort((a, b) => a.getTime() - b.getTime());
}

export function formatLocal(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
