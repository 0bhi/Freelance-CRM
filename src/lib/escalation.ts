import { differenceInCalendarDays, startOfDay } from "date-fns";
import { EscalationLevel, InvoiceStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { sendPaymentReminderEmail } from "@/lib/email/send";
import { formatCurrency, formatDate } from "@/lib/format";
import { isInvoiceOverdue } from "@/lib/rules";

export type EscalationTier = {
  daysOverdue: number;
  level: EscalationLevel;
  template: "gentle" | "firm" | "final";
};

export const ESCALATION_TIERS: EscalationTier[] = [
  { daysOverdue: 1, level: EscalationLevel.GENTLE, template: "gentle" },
  { daysOverdue: 7, level: EscalationLevel.FIRM, template: "firm" },
  { daysOverdue: 14, level: EscalationLevel.FINAL, template: "final" },
];

const LEVEL_ORDER: EscalationLevel[] = [
  EscalationLevel.NONE,
  EscalationLevel.GENTLE,
  EscalationLevel.FIRM,
  EscalationLevel.FINAL,
];

function levelIndex(level: EscalationLevel): number {
  return LEVEL_ORDER.indexOf(level);
}

export function getDaysOverdue(dueDate: Date): number {
  const today = startOfDay(new Date());
  const due = startOfDay(dueDate);
  return Math.max(0, differenceInCalendarDays(today, due));
}

export function getNextEscalationTier(
  dueDate: Date,
  currentLevel: EscalationLevel,
): EscalationTier | null {
  const daysOverdue = getDaysOverdue(dueDate);
  const currentIdx = levelIndex(currentLevel);

  let candidate: EscalationTier | null = null;
  for (const tier of ESCALATION_TIERS) {
    if (daysOverdue >= tier.daysOverdue && levelIndex(tier.level) > currentIdx) {
      candidate = tier;
    }
  }
  return candidate;
}

export type EscalationRunResult = {
  processed: number;
  sent: number;
  skipped: number;
  errors: string[];
};

export async function runOverdueEscalation(): Promise<EscalationRunResult> {
  const result: EscalationRunResult = {
    processed: 0,
    sent: 0,
    skipped: 0,
    errors: [],
  };

  const invoices = await db.invoice.findMany({
    where: { status: InvoiceStatus.PENDING },
    include: { client: true },
  });

  const overdue = invoices.filter(isInvoiceOverdue);

  for (const invoice of overdue) {
    result.processed++;

    if (!invoice.client.email) {
      result.skipped++;
      continue;
    }

    const tier = getNextEscalationTier(invoice.dueDate, invoice.escalationLevel);
    if (!tier) {
      result.skipped++;
      continue;
    }

    if (
      invoice.lastReminderAt &&
      differenceInCalendarDays(new Date(), invoice.lastReminderAt) < 1
    ) {
      result.skipped++;
      continue;
    }

    const emailResult = await sendPaymentReminderEmail({
      to: invoice.client.email,
      clientId: invoice.clientId,
      invoiceId: invoice.id,
      clientName: invoice.client.name,
      amount: formatCurrency(Number(invoice.amount), invoice.currency),
      dueDate: formatDate(invoice.dueDate),
      paymentLink: invoice.paymentLinkUrl,
      escalation: tier.template,
    });

    if (!emailResult.ok) {
      result.errors.push(`${invoice.id}: ${emailResult.error}`);
      continue;
    }

    await db.invoice.update({
      where: { id: invoice.id },
      data: {
        escalationLevel: tier.level,
        lastReminderAt: new Date(),
        remindersSent: { increment: 1 },
      },
    });

    result.sent++;
  }

  return result;
}
