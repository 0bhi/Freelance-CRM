import { Resend } from "resend";
import { EmailType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  type: EmailType;
  clientId?: string;
  invoiceId?: string;
};

export type SendEmailResult =
  | { ok: true; messageId: string }
  | { ok: false; error: string };

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const resend = getResend();
  const from = process.env.EMAIL_FROM;

  if (!resend || !from) {
    return { ok: false, error: "Email is not configured. Set RESEND_API_KEY and EMAIL_FROM." };
  }

  const { data, error } = await resend.emails.send({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  await db.emailLog.create({
    data: {
      clientId: input.clientId ?? null,
      invoiceId: input.invoiceId ?? null,
      type: input.type,
      to: input.to,
      subject: input.subject,
      providerMessageId: data?.id ?? null,
    },
  });

  return { ok: true, messageId: data?.id ?? "sent" };
}

function wrapHtml(body: string, paymentLink?: string): string {
  const linkBlock = paymentLink
    ? `<p style="margin:24px 0"><a href="${paymentLink}" style="background:#4f46e5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">Pay now</a></p><p style="color:#64748b;font-size:13px">Or copy this link: ${paymentLink}</p>`
    : "";

  return `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#1e293b;line-height:1.6">
    ${body.split("\n\n").map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}
    ${linkBlock}
  </div>`;
}

export async function sendInvoiceEmail(params: {
  to: string;
  clientId: string;
  invoiceId: string;
  clientName: string;
  amount: string;
  dueDate: string;
  paymentLink?: string | null;
  service?: string;
}): Promise<SendEmailResult> {
  const service = params.service ? ` for ${params.service}` : "";
  const subject = `Invoice${service} — ${params.amount} due ${params.dueDate}`;
  const text = `Hi ${params.clientName},

Please find your invoice${service} below:

Amount: ${params.amount}
Due date: ${params.dueDate}
${params.paymentLink ? `\nPay online: ${params.paymentLink}` : ""}

Thank you for your business!

Best regards`;

  return sendEmail({
    to: params.to,
    subject,
    text,
    html: wrapHtml(text, params.paymentLink ?? undefined),
    type: EmailType.INVOICE_SENT,
    clientId: params.clientId,
    invoiceId: params.invoiceId,
  });
}

export async function sendPaymentReminderEmail(params: {
  to: string;
  clientId: string;
  invoiceId: string;
  clientName: string;
  amount: string;
  dueDate: string;
  paymentLink?: string | null;
  escalation?: "gentle" | "firm" | "final";
}): Promise<SendEmailResult> {
  const escalation = params.escalation ?? "gentle";

  const intros: Record<typeof escalation, string> = {
    gentle: `Hope you're doing well. This is a friendly reminder about your invoice for ${params.amount}, which was due on ${params.dueDate}.`,
    firm: `I'm following up on your invoice for ${params.amount}, which was due on ${params.dueDate}. Could you please confirm when payment will be sent?`,
    final: `This is a final reminder regarding your overdue invoice for ${params.amount} (due ${params.dueDate}). Please arrange payment at your earliest convenience to avoid further follow-up.`,
  };

  const subjectMap = {
    gentle: `Friendly reminder: invoice due ${params.dueDate}`,
    firm: `Payment overdue — invoice for ${params.amount}`,
    final: `Final notice: overdue invoice for ${params.amount}`,
  };

  const text = `Hi ${params.clientName},

${intros[escalation]}

${params.paymentLink ? `Pay online: ${params.paymentLink}` : "If you've already sent payment, please disregard this message — thank you!"}

Best regards`;

  return sendEmail({
    to: params.to,
    subject: subjectMap[escalation],
    text,
    html: wrapHtml(text, params.paymentLink ?? undefined),
    type:
      escalation === "gentle"
        ? EmailType.PAYMENT_REMINDER
        : EmailType.PAYMENT_ESCALATION,
    clientId: params.clientId,
    invoiceId: params.invoiceId,
  });
}

export async function sendProposalFollowUpEmail(params: {
  to: string;
  clientId: string;
  clientName: string;
  service?: string;
}): Promise<SendEmailResult> {
  const service = params.service ? ` for the ${params.service} project` : "";
  const subject = "Following up on your inquiry";
  const text = `Hi ${params.clientName},

I wanted to follow up on the proposal I sent${service}. Please let me know if you have any questions or if you'd like to discuss anything further.

Happy to adjust the scope or timeline if needed.

Best regards`;

  return sendEmail({
    to: params.to,
    subject,
    text,
    html: wrapHtml(text),
    type: EmailType.PROPOSAL_FOLLOWUP,
    clientId: params.clientId,
  });
}
