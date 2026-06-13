import { db } from "@/lib/db";
import {
  isInvoiceOverdue,
  needsLeadReply,
  needsProposalFollowUp,
} from "@/lib/rules";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ClientWithInvoices } from "./clients";

export type ActionType =
  | "overdue_invoice"
  | "lead_reply"
  | "proposal_followup"
  | "waiting_on_client";

export type DashboardAction = {
  clientId: string;
  clientName: string;
  type: ActionType;
  label: string;
  urgency: number;
};

export type DashboardStats = {
  leadsNeedReply: number;
  proposalsNeedFollowUp: number;
  overdueTotal: number;
  overdueTotalFormatted: string;
  actions: DashboardAction[];
};

function getActionPriority(type: ActionType): number {
  switch (type) {
    case "overdue_invoice":
      return 0;
    case "lead_reply":
      return 1;
    case "proposal_followup":
      return 2;
    case "waiting_on_client":
      return 3;
    default:
      return 4;
  }
}

function buildActionsForClient(client: ClientWithInvoices): DashboardAction[] {
  const actions: DashboardAction[] = [];

  const overdueInv = client.invoices.find(isInvoiceOverdue);
  if (overdueInv) {
    actions.push({
      clientId: client.id,
      clientName: client.name,
      type: "overdue_invoice",
      label: `Chase invoice — ${formatCurrency(Number(overdueInv.amount))} overdue`,
      urgency: getActionPriority("overdue_invoice"),
    });
  }

  if (needsLeadReply(client)) {
    actions.push({
      clientId: client.id,
      clientName: client.name,
      type: "lead_reply",
      label: client.nextFollowUp
        ? `Reply to lead — follow-up was due ${formatDate(client.nextFollowUp)}`
        : "Reply to lead — no response yet",
      urgency: getActionPriority("lead_reply"),
    });
  }

  if (needsProposalFollowUp(client)) {
    actions.push({
      clientId: client.id,
      clientName: client.name,
      type: "proposal_followup",
      label: "Follow up on proposal — going cold",
      urgency: getActionPriority("proposal_followup"),
    });
  }

  return actions;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const clients = await db.client.findMany({
    include: { invoices: true },
  });

  const leadsNeedReply = clients.filter(needsLeadReply).length;
  const proposalsNeedFollowUp = clients.filter(needsProposalFollowUp).length;

  const overdueTotal = clients
    .flatMap((c) => c.invoices)
    .filter(isInvoiceOverdue)
    .reduce((sum, inv) => sum + Number(inv.amount), 0);

  const actionMap = new Map<string, DashboardAction>();
  for (const client of clients) {
    const clientActions = buildActionsForClient(client);
    for (const action of clientActions) {
      const existing = actionMap.get(client.id);
      if (!existing || action.urgency < existing.urgency) {
        actionMap.set(client.id, action);
      }
    }
  }

  const actions = Array.from(actionMap.values()).sort(
    (a, b) => a.urgency - b.urgency,
  );

  return {
    leadsNeedReply,
    proposalsNeedFollowUp,
    overdueTotal,
    overdueTotalFormatted: formatCurrency(overdueTotal),
    actions,
  };
}
