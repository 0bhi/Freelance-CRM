-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('STRIPE', 'RAZORPAY');

-- CreateEnum
CREATE TYPE "EmailType" AS ENUM ('INVOICE_SENT', 'PAYMENT_REMINDER', 'PAYMENT_ESCALATION', 'PROPOSAL_FOLLOWUP');

-- CreateEnum
CREATE TYPE "EscalationLevel" AS ENUM ('NONE', 'GENTLE', 'FIRM', 'FINAL');

-- AlterTable
ALTER TABLE "Client" ADD COLUMN "googleFollowUpEventId" TEXT,
ADD COLUMN "googleDeadlineEventId" TEXT;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN "paymentProvider" "PaymentProvider",
ADD COLUMN "paymentLinkUrl" TEXT,
ADD COLUMN "stripePaymentLinkId" TEXT,
ADD COLUMN "razorpayPaymentLinkId" TEXT,
ADD COLUMN "escalationLevel" "EscalationLevel" NOT NULL DEFAULT 'NONE',
ADD COLUMN "lastReminderAt" TIMESTAMP(3),
ADD COLUMN "remindersSent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "googleDueEventId" TEXT;

-- CreateTable
CREATE TABLE "EmailLog" (
    "id" TEXT NOT NULL,
    "clientId" TEXT,
    "invoiceId" TEXT,
    "type" "EmailType" NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "providerMessageId" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "googleRefreshToken" TEXT,
    "googleCalendarId" TEXT NOT NULL DEFAULT 'primary',
    "googleConnectedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppSettings_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "EmailLog" ADD CONSTRAINT "EmailLog_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailLog" ADD CONSTRAINT "EmailLog_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;
