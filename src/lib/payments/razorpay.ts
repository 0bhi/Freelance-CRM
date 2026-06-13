import Razorpay from "razorpay";
import crypto from "crypto";

function getRazorpay(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured");
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export type CreateRazorpayPaymentLinkInput = {
  invoiceId: string;
  amount: number;
  currency: string;
  clientName: string;
  clientEmail?: string | null;
  description?: string;
  dueDate: Date;
};

export async function createRazorpayPaymentLink(
  input: CreateRazorpayPaymentLinkInput,
): Promise<{ url: string; id: string }> {
  const razorpay = getRazorpay();
  const amountPaise = Math.round(input.amount * 100);

  const link = await razorpay.paymentLink.create({
    amount: amountPaise,
    currency: input.currency.toUpperCase(),
    description: input.description ?? `Invoice for ${input.clientName}`,
    customer: input.clientEmail
      ? { name: input.clientName, email: input.clientEmail }
      : { name: input.clientName },
    notify: input.clientEmail ? { email: true, sms: false } : { email: false, sms: false },
    reminder_enable: true,
    expire_by: Math.floor(input.dueDate.getTime() / 1000) + 30 * 24 * 60 * 60,
    notes: { invoiceId: input.invoiceId },
  });

  if (!link.short_url) {
    throw new Error("Razorpay did not return a payment link URL");
  }

  return { url: link.short_url, id: link.id };
}

export function verifyRazorpayWebhookSignature(
  body: string,
  signature: string,
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");
  return expected === signature;
}
