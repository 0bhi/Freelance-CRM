"use server";

import { revalidatePath } from "next/cache";
import { disconnectGoogleCalendar } from "@/lib/google-calendar";

export async function disconnectGoogleCalendarAction() {
  await disconnectGoogleCalendar();
  revalidatePath("/settings");
  return { success: true };
}

export async function runEscalationAction() {
  const { runOverdueEscalation } = await import("@/lib/escalation");
  const result = await runOverdueEscalation();

  revalidatePath("/");
  revalidatePath("/settings");
  return { success: true, result };
}
