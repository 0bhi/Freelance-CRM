"use server";

import { revalidatePath } from "next/cache";
import { PipelineStage } from "@/generated/prisma/client";
import { createInvoice, markInvoicePaid } from "@/lib/queries/invoices";
import { updateClientStage } from "@/lib/queries/clients";
import {
  sendInvoiceEmail,
  sendPaymentReminderEmail,
  sendProposalFollowUpEmail,
  isEmailConfigured,
} from "@/lib/email/send";
import { formatCurrency, formatDate } from "@/lib/format";
import { getInvoiceById } from "@/lib/queries/invoices";

function parseNumber(value: FormDataEntryValue | null): number | undefined {
  if (!value || value === "") return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
}

export async function createInvoiceAction(formData: FormData) {
  const clientId = String(formData.get("clientId") ?? "");
  const amount = parseNumber(formData.get("amount"));
  const dueDateStr = String(formData.get("dueDate") ?? "");

  if (!clientId || !amount || !dueDateStr) {
    return { error: "Amount and due date are required" };
  }

  const sendEmail = formData.get("sendEmail") === "on";

  await createInvoice({
    clientId,
    amount,
    dueDate: new Date(dueDateStr),
    notes: String(formData.get("notes") ?? "").trim() || undefined,
    sendEmail,
  });

  const stage = formData.get("updateStage");
  if (stage === "INVOICED") {
    await updateClientStage(clientId, PipelineStage.INVOICED);
  }

  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/clients/${clientId}`);
  return { success: true };
}

export async function markInvoicePaidAction(invoiceId: string, clientId: string) {
  await markInvoicePaid(invoiceId);

  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/clients/${clientId}`);
  return { success: true };
}

export async function sendInvoiceEmailAction(invoiceId: string) {
  if (!isEmailConfigured()) {
    return { error: "Email is not configured. Add RESEND_API_KEY and EMAIL_FROM in settings." };
  }

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) return { error: "Invoice not found" };
  if (!invoice.client.email) return { error: "Client has no email address" };

  const result = await sendInvoiceEmail({
    to: invoice.client.email,
    clientId: invoice.clientId,
    invoiceId: invoice.id,
    clientName: invoice.client.name,
    amount: formatCurrency(Number(invoice.amount), invoice.currency),
    dueDate: formatDate(invoice.dueDate),
    paymentLink: invoice.paymentLinkUrl,
    service: invoice.client.service ?? undefined,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/clients/${invoice.clientId}`);
  return { success: true };
}

export async function sendPaymentReminderAction(invoiceId: string) {
  if (!isEmailConfigured()) {
    return { error: "Email is not configured. Add RESEND_API_KEY and EMAIL_FROM in settings." };
  }

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) return { error: "Invoice not found" };
  if (!invoice.client.email) return { error: "Client has no email address" };

  const result = await sendPaymentReminderEmail({
    to: invoice.client.email,
    clientId: invoice.clientId,
    invoiceId: invoice.id,
    clientName: invoice.client.name,
    amount: formatCurrency(Number(invoice.amount), invoice.currency),
    dueDate: formatDate(invoice.dueDate),
    paymentLink: invoice.paymentLinkUrl,
    escalation: "gentle",
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/clients/${invoice.clientId}`);
  revalidatePath("/");
  return { success: true };
}

export async function sendProposalFollowUpAction(clientId: string) {
  if (!isEmailConfigured()) {
    return { error: "Email is not configured. Add RESEND_API_KEY and EMAIL_FROM in settings." };
  }

  const { getClientById } = await import("@/lib/queries/clients");
  const client = await getClientById(clientId);
  if (!client) return { error: "Client not found" };
  if (!client.email) return { error: "Client has no email address" };

  const result = await sendProposalFollowUpEmail({
    to: client.email,
    clientId: client.id,
    clientName: client.name,
    service: client.service ?? undefined,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/");
  return { success: true };
}
