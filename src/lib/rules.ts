import { differenceInCalendarDays, startOfDay } from "date-fns";
import { InvoiceStatus, PipelineStage } from "@/generated/prisma/enums";

export type ClientForRules = {
  nextFollowUp: Date | null;
  stage: string;
  updatedAt: Date;
  followUpCadenceDays: number;
};

export type InvoiceForRules = {
  status: string;
  dueDate: Date;
};

export const PIPELINE_STAGES = [
  PipelineStage.NEW_LEAD,
  PipelineStage.CONTACTED,
  PipelineStage.PROPOSAL_SENT,
  PipelineStage.WON,
  PipelineStage.ACTIVE,
  PipelineStage.WAITING_ON_CLIENT,
  PipelineStage.INVOICED,
  PipelineStage.PAID,
  PipelineStage.CLOSED,
] as const;

export function startOfToday(): Date {
  return startOfDay(new Date());
}

export function isInvoiceOverdue(invoice: InvoiceForRules): boolean {
  if (invoice.status === InvoiceStatus.PAID) return false;
  return startOfDay(invoice.dueDate) < startOfToday();
}

export function isFollowUpDue(client: ClientForRules): boolean {
  const today = startOfToday();

  if (client.nextFollowUp && startOfDay(client.nextFollowUp) <= today) {
    return true;
  }

  if (client.stage === PipelineStage.PROPOSAL_SENT) {
    const daysSinceUpdate = differenceInCalendarDays(today, startOfDay(client.updatedAt));
    return daysSinceUpdate >= client.followUpCadenceDays;
  }

  if (
    client.stage === PipelineStage.NEW_LEAD ||
    client.stage === PipelineStage.CONTACTED
  ) {
    if (!client.nextFollowUp) {
      const daysSinceUpdate = differenceInCalendarDays(today, startOfDay(client.updatedAt));
      return daysSinceUpdate >= client.followUpCadenceDays;
    }
  }

  return false;
}

export function needsLeadReply(client: ClientForRules): boolean {
  if (client.stage !== PipelineStage.NEW_LEAD && client.stage !== PipelineStage.CONTACTED) {
    return false;
  }
  return isFollowUpDue(client);
}

export function needsProposalFollowUp(client: ClientForRules): boolean {
  if (client.stage !== PipelineStage.PROPOSAL_SENT) return false;
  return isFollowUpDue(client);
}

export function hasPendingInvoice(invoices: InvoiceForRules[]): boolean {
  return invoices.some((inv) => inv.status === InvoiceStatus.PENDING);
}

export function hasOverdueInvoice(invoices: InvoiceForRules[]): boolean {
  return invoices.some(isInvoiceOverdue);
}
