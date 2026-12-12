import type { NextRequest } from "next/server";
import { sendAppointmentReminders, sendBirthdayGreetings, sendMaintenanceReminders } from "@/lib/reminders";

export const maxDuration = 60;

// Vercel Cron la llama una vez al día (ver vercel.json) con el CRON_SECRET.
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const citas = await sendAppointmentReminders();
  const mantenimiento = await sendMaintenanceReminders();
  const cumpleanos = await sendBirthdayGreetings();
  return Response.json({ citas, mantenimiento, cumpleanos });
}
