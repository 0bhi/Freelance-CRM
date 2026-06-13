import { PaymentProvider } from "@/generated/prisma/enums";
import { pickPaymentProvider } from "@/lib/integrations";
import { createRazorpayPaymentLink } from "./razorpay";
import { createStripePaymentLink } from "./stripe";

export type CreatePaymentLinkInput = {
  invoiceId: string;
  amount: number;
  currency: string;
  clientName: string;
  clientEmail?: string | null;
  description?: string;
  dueDate: Date;
};

export type PaymentLinkResult = {
  provider: PaymentProvider;
  url: string;
  providerId: string;
};

export async function createPaymentLinkForInvoice(
  input: CreatePaymentLinkInput,
): Promise<PaymentLinkResult | null> {
  const provider = pickPaymentProvider(input.currency);
  if (!provider) return null;

  if (provider === "razorpay") {
    const link = await createRazorpayPaymentLink(input);
    return {
      provider: PaymentProvider.RAZORPAY,
      url: link.url,
      providerId: link.id,
    };
  }

  const link = await createStripePaymentLink({
    invoiceId: input.invoiceId,
    amount: input.amount,
    currency: input.currency,
    clientName: input.clientName,
    description: input.description,
  });

  return {
    provider: PaymentProvider.STRIPE,
    url: link.url,
    providerId: link.id,
  };
}
