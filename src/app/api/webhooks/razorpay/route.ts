import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { markInvoicePaidById } from "@/lib/queries/invoices";

type RazorpayWebhookPayload = {
  event: string;
  payload: {
    payment_link?: {
      entity?: {
        notes?: { invoiceId?: string };
      };
    };
    payment?: {
      entity?: {
        notes?: { invoiceId?: string };
      };
    };
  };
};

export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature");
  const body = await request.text();

  if (!signature || !verifyRazorpayWebhookSignature(body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const payload = JSON.parse(body) as RazorpayWebhookPayload;

  if (
    payload.event === "payment_link.paid" ||
    payload.event === "payment.captured"
  ) {
    const invoiceId =
      payload.payload.payment_link?.entity?.notes?.invoiceId ??
      payload.payload.payment?.entity?.notes?.invoiceId;

    if (invoiceId) {
      await markInvoicePaidById(invoiceId);
    }
  }

  return NextResponse.json({ received: true });
}
