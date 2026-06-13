"use client";

import { useState, useTransition } from "react";
import type { SerializedClientWithInvoices } from "@/lib/serialize";
import {
  createInvoiceAction,
  markInvoicePaidAction,
  sendInvoiceEmailAction,
} from "@/lib/actions/invoices";
import { formatCurrency, formatDate } from "@/lib/format";
import { isInvoiceOverdue } from "@/lib/rules";
import { InvoiceStatus, PaymentProvider } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReminderButtons } from "@/components/invoices/reminder-buttons";
import { Copy, ExternalLink, Send, CheckCircle2 } from "lucide-react";

function toDateInput(date: Date): string {
  return new Date(date).toISOString().split("T")[0];
}

const defaultDueDate = toDateInput(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000));

type InvoiceSectionProps = {
  client: SerializedClientWithInvoices;
  emailConfigured?: boolean;
  paymentsConfigured?: boolean;
};

function providerLabel(provider: PaymentProvider | null | undefined): string {
  if (provider === PaymentProvider.STRIPE) return "Stripe";
  if (provider === PaymentProvider.RAZORPAY) return "Razorpay";
  return "";
}

export function InvoiceSection({
  client,
  emailConfigured = false,
  paymentsConfigured = false,
}: InvoiceSectionProps) {
  const [isPending, startTransition] = useTransition();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("clientId", client.id);
    setMessage(null);
    startTransition(async () => {
      await createInvoiceAction(formData);
      (e.target as HTMLFormElement).reset();
      setMessage("Invoice created with payment link.");
    });
  }

  function handleMarkPaid(invoiceId: string) {
    startTransition(async () => {
      await markInvoicePaidAction(invoiceId, client.id);
    });
  }

  function handleSendInvoice(invoiceId: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await sendInvoiceEmailAction(invoiceId);
      if ("error" in result && result.error) {
        setMessage(result.error);
      } else {
        setMessage("Invoice email sent.");
      }
    });
  }

  async function copyLink(url: string, id: string) {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const pendingInvoice = client.invoices.find(
    (inv) => inv.status === InvoiceStatus.PENDING,
  );

  return (
    <div className="space-y-4">
      {message && (
        <p className="text-sm text-indigo-600">{message}</p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {client.invoices.length === 0 ? (
            <p className="text-sm text-zinc-500">No invoices yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {client.invoices.map((invoice) => {
                const overdue = isInvoiceOverdue(invoice);
                return (
                  <li key={invoice.id} className="space-y-2 py-3">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">
                          {formatCurrency(Number(invoice.amount), invoice.currency)}
                        </p>
                        <p className="text-sm text-zinc-500">
                          Due {formatDate(invoice.dueDate)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {invoice.status === InvoiceStatus.PAID ? (
                          <Badge variant="success">
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Paid
                          </Badge>
                        ) : overdue ? (
                          <Badge variant="destructive">Overdue</Badge>
                        ) : (
                          <Badge variant="warning">Pending</Badge>
                        )}
                        {invoice.paymentProvider && (
                          <Badge variant="secondary">
                            {providerLabel(invoice.paymentProvider)}
                          </Badge>
                        )}
                        {invoice.status === InvoiceStatus.PENDING && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleMarkPaid(invoice.id)}
                            disabled={isPending}
                          >
                            Mark paid
                          </Button>
                        )}
                      </div>
                    </div>

                    {invoice.paymentLinkUrl && invoice.status === InvoiceStatus.PENDING && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2">
                        <span className="text-xs font-medium text-indigo-700">Payment link</span>
                        <Button size="sm" variant="ghost" className="h-7 px-2" asChild>
                          <a
                            href={invoice.paymentLinkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open
                          </a>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2"
                          onClick={() => copyLink(invoice.paymentLinkUrl!, invoice.id)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {copiedId === invoice.id ? "Copied!" : "Copy"}
                        </Button>
                        {emailConfigured && client.email && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2"
                            onClick={() => handleSendInvoice(invoice.id)}
                            disabled={isPending}
                          >
                            <Send className="h-3.5 w-3.5" />
                            Email invoice
                          </Button>
                        )}
                      </div>
                    )}

                    {invoice.remindersSent > 0 && invoice.status === InvoiceStatus.PENDING && (
                      <p className="text-xs text-zinc-500">
                        {invoice.remindersSent} reminder{invoice.remindersSent !== 1 ? "s" : ""}{" "}
                        sent
                        {invoice.escalationLevel !== "NONE" &&
                          ` · escalation: ${invoice.escalationLevel.toLowerCase()}`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {pendingInvoice && (
        <ReminderButtons
          clientId={client.id}
          clientName={client.name}
          clientEmail={client.email}
          service={client.service}
          invoiceId={pendingInvoice.id}
          amount={formatCurrency(Number(pendingInvoice.amount), pendingInvoice.currency)}
          dueDate={formatDate(pendingInvoice.dueDate)}
          isOverdue={isInvoiceOverdue(pendingInvoice)}
          emailConfigured={emailConfigured}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Add invoice</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <input type="hidden" name="updateStage" value="INVOICED" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹) *</Label>
                <Input id="amount" name="amount" type="number" min="0" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate">Due date *</Label>
                <Input
                  id="dueDate"
                  name="dueDate"
                  type="date"
                  required
                  defaultValue={defaultDueDate}
                />
              </div>
            </div>

            {paymentsConfigured && (
              <p className="text-xs text-slate-500">
                A payment link will be created automatically when you add this invoice.
              </p>
            )}

            {emailConfigured && client.email && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" name="sendEmail" defaultChecked className="rounded" />
                Email invoice to {client.email}
              </label>
            )}

            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add invoice"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
