export type IntegrationStatus = {
  email: boolean;
  stripe: boolean;
  razorpay: boolean;
  googleCalendar: boolean;
  appUrl: string;
};

export function getIntegrationStatus(googleConnected = false): IntegrationStatus {
  return {
    email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    razorpay: Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
    ),
    googleCalendar:
      googleConnected &&
      Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    appUrl: process.env.APP_URL ?? "http://localhost:3000",
  };
}

export function getPaymentsConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY ||
      (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  );
}

export function pickPaymentProvider(currency: string): "stripe" | "razorpay" | null {
  const isInr = currency.toUpperCase() === "INR";
  if (isInr && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return "razorpay";
  }
  if (process.env.STRIPE_SECRET_KEY) {
    return "stripe";
  }
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return "razorpay";
  }
  return null;
}
