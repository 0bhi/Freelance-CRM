import { NextResponse } from "next/server";
import { verifyStripeWebhook } from "@/lib/payments/stripe";
import { markInvoicePaidById, markInvoicePaidByProviderId } from "@/lib/queries/invoices";
import { PaymentProvider } from "@/generated/prisma/enums";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const payload = await request.text();

  try {
    const event = verifyStripeWebhook(payload, signature);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const invoiceId = session.metadata?.invoiceId;

      if (invoiceId) {
        await markInvoicePaidById(invoiceId);
      } else if (session.payment_link) {
        const linkId =
          typeof session.payment_link === "string"
            ? session.payment_link
            : session.payment_link.id;
        if (linkId) {
          await markInvoicePaidByProviderId(PaymentProvider.STRIPE, linkId);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
