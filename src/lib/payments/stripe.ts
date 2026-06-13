import Stripe from "stripe";

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key);
}

export type CreateStripePaymentLinkInput = {
  invoiceId: string;
  amount: number;
  currency: string;
  clientName: string;
  description?: string;
};

export async function createStripePaymentLink(
  input: CreateStripePaymentLinkInput,
): Promise<{ url: string; id: string }> {
  const stripe = getStripe();
  const currency = input.currency.toLowerCase();
  const unitAmount = Math.round(input.amount * 100);

  const product = await stripe.products.create({
    name: `Invoice — ${input.clientName}`,
    description: input.description ?? `Payment for ${input.clientName}`,
    metadata: { invoiceId: input.invoiceId },
  });

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: unitAmount,
    currency,
  });

  const paymentLink = await stripe.paymentLinks.create({
    line_items: [{ price: price.id, quantity: 1 }],
    metadata: { invoiceId: input.invoiceId },
    after_completion: {
      type: "hosted_confirmation",
      hosted_confirmation: {
        custom_message: "Thank you! Your payment has been received.",
      },
    },
  });

  if (!paymentLink.url) {
    throw new Error("Stripe did not return a payment link URL");
  }

  return { url: paymentLink.url, id: paymentLink.id };
}

export function verifyStripeWebhook(
  payload: string,
  signature: string,
): Stripe.Event {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(payload, signature, secret);
}
