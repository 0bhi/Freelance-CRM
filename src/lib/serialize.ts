import type { ClientWithInvoices } from "@/lib/queries/clients";
import type {
  EscalationLevel,
  InvoiceStatus,
  LeadSource,
  PaymentProvider,
  PipelineStage,
} from "@/generated/prisma/enums";

export type SerializedInvoice = {
  id: string;
  clientId: string;
  amount: number;
  currency: string;
  dueDate: Date;
  status: InvoiceStatus;
  paidAt: Date | null;
  notes: string | null;
  paymentProvider: PaymentProvider | null;
  paymentLinkUrl: string | null;
  stripePaymentLinkId: string | null;
  razorpayPaymentLinkId: string | null;
  escalationLevel: EscalationLevel;
  lastReminderAt: Date | null;
  remindersSent: number;
  googleDueEventId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type SerializedClientWithInvoices = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  service: string | null;
  source: LeadSource | null;
  expectedValue: number | null;
  stage: PipelineStage;
  notes: string | null;
  projectDeadline: Date | null;
  nextFollowUp: Date | null;
  followUpCadenceDays: number;
  googleFollowUpEventId: string | null;
  googleDeadlineEventId: string | null;
  createdAt: Date;
  updatedAt: Date;
  invoices: SerializedInvoice[];
};

export function serializeClient(client: ClientWithInvoices): SerializedClientWithInvoices {
  return {
    ...client,
    expectedValue: client.expectedValue != null ? Number(client.expectedValue) : null,
    invoices: client.invoices.map((invoice) => ({
      ...invoice,
      amount: Number(invoice.amount),
    })),
  };
}

export function serializeClients(
  clients: ClientWithInvoices[],
): SerializedClientWithInvoices[] {
  return clients.map(serializeClient);
}
