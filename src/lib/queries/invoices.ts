import { db } from "@/lib/db";
import { InvoiceStatus, PaymentProvider, PipelineStage } from "@/generated/prisma/client";
import { isInvoiceOverdue } from "@/lib/rules";
import { createPaymentLinkForInvoice } from "@/lib/payments";
import { syncInvoiceDueCalendar } from "@/lib/google-calendar";
import { sendInvoiceEmail } from "@/lib/email/send";
import { formatCurrency, formatDate } from "@/lib/format";
import { getIntegrationStatus } from "@/lib/integrations";

export type CreateInvoiceInput = {
  clientId: string;
  amount: number;
  dueDate: Date;
  notes?: string;
  currency?: string;
  sendEmail?: boolean;
};

export async function createInvoice(input: CreateInvoiceInput) {
  const client = await db.client.findUniqueOrThrow({
    where: { id: input.clientId },
  });

  const currency = input.currency ?? "INR";

  const invoice = await db.invoice.create({
    data: {
      clientId: input.clientId,
      amount: input.amount,
      dueDate: input.dueDate,
      notes: input.notes || null,
      currency,
    },
  });

  let paymentLinkUrl: string | null = null;
  let paymentProvider: PaymentProvider | null = null;
  let stripePaymentLinkId: string | null = null;
  let razorpayPaymentLinkId: string | null = null;

  try {
    const link = await createPaymentLinkForInvoice({
      invoiceId: invoice.id,
      amount: input.amount,
      currency,
      clientName: client.name,
      clientEmail: client.email,
      description: client.service
        ? `Invoice for ${client.service}`
        : `Invoice for ${client.name}`,
      dueDate: input.dueDate,
    });

    if (link) {
      paymentLinkUrl = link.url;
      paymentProvider = link.provider;
      if (link.provider === PaymentProvider.STRIPE) {
        stripePaymentLinkId = link.providerId;
      } else {
        razorpayPaymentLinkId = link.providerId;
      }
    }
  } catch (err) {
    console.error("Payment link creation failed:", err);
  }

  const { appUrl } = getIntegrationStatus();
  let googleDueEventId: string | null = null;
  try {
    googleDueEventId = await syncInvoiceDueCalendar({
      invoiceId: invoice.id,
      clientId: client.id,
      clientName: client.name,
      dueDate: input.dueDate,
      amount: formatCurrency(input.amount, currency),
      existingEventId: null,
      appUrl,
    });
  } catch (err) {
    console.error("Calendar sync failed:", err);
  }

  const updated = await db.invoice.update({
    where: { id: invoice.id },
    data: {
      paymentLinkUrl,
      paymentProvider,
      stripePaymentLinkId,
      razorpayPaymentLinkId,
      googleDueEventId,
    },
  });

  if (input.sendEmail && client.email) {
    try {
      await sendInvoiceEmail({
        to: client.email,
        clientId: client.id,
        invoiceId: invoice.id,
        clientName: client.name,
        amount: formatCurrency(input.amount, currency),
        dueDate: formatDate(input.dueDate),
        paymentLink: paymentLinkUrl,
        service: client.service ?? undefined,
      });
    } catch (err) {
      console.error("Invoice email failed:", err);
    }
  }

  return updated;
}

export async function markInvoicePaid(id: string) {
  const invoice = await db.invoice.update({
    where: { id },
    data: {
      status: InvoiceStatus.PAID,
      paidAt: new Date(),
    },
    include: { client: true },
  });

  await db.client.update({
    where: { id: invoice.clientId },
    data: { stage: PipelineStage.PAID },
  });

  return invoice;
}

export async function markInvoicePaidByProviderId(
  provider: PaymentProvider,
  providerId: string,
): Promise<boolean> {
  const invoice =
    provider === PaymentProvider.STRIPE
      ? await db.invoice.findFirst({ where: { stripePaymentLinkId: providerId } })
      : await db.invoice.findFirst({ where: { razorpayPaymentLinkId: providerId } });

  if (!invoice || invoice.status === InvoiceStatus.PAID) return false;

  await markInvoicePaid(invoice.id);
  return true;
}

export async function markInvoicePaidById(invoiceId: string): Promise<boolean> {
  const invoice = await db.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.status === InvoiceStatus.PAID) return false;
  await markInvoicePaid(invoice.id);
  return true;
}

export async function getOverdueInvoicesTotal(): Promise<number> {
  const invoices = await db.invoice.findMany({
    where: { status: InvoiceStatus.PENDING },
  });
  return invoices
    .filter(isInvoiceOverdue)
    .reduce((sum, inv) => sum + Number(inv.amount), 0);
}

export async function getInvoiceById(id: string) {
  return db.invoice.findUnique({
    where: { id },
    include: { client: true },
  });
}
