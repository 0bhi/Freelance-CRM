"use client";

import { useState, useTransition } from "react";
import { Copy, Mail, Send } from "lucide-react";
import {
  sendPaymentReminderAction,
  sendProposalFollowUpAction,
} from "@/lib/actions/invoices";
import {
  buildMailtoLink,
  buildPaymentNudgeTemplate,
  buildProposalFollowUpTemplate,
  templateToPlainText,
} from "@/lib/email-templates";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ReminderButtonsProps = {
  clientId: string;
  clientName: string;
  clientEmail: string | null;
  service: string | null;
  invoiceId?: string;
  amount?: string;
  dueDate?: string;
  isOverdue?: boolean;
  showProposalFollowUp?: boolean;
  emailConfigured?: boolean;
};

export function ReminderButtons({
  clientId,
  clientName,
  clientEmail,
  service,
  invoiceId,
  amount,
  dueDate,
  isOverdue,
  showProposalFollowUp,
  emailConfigured = false,
}: ReminderButtonsProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const paymentTemplate = buildPaymentNudgeTemplate({
    clientName,
    amount,
    dueDate,
    service: service ?? undefined,
  });

  const proposalTemplate = buildProposalFollowUpTemplate({
    clientName,
    service: service ?? undefined,
  });

  async function copyTemplate(key: string, template: { subject: string; body: string }) {
    await navigator.clipboard.writeText(templateToPlainText(template));
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  function openMailto(template: { subject: string; body: string }) {
    const link = buildMailtoLink(clientEmail, template);
    if (link) window.location.href = link;
  }

  function sendPaymentReminder() {
    if (!invoiceId) return;
    setMessage(null);
    startTransition(async () => {
      const result = await sendPaymentReminderAction(invoiceId);
      if ("error" in result && result.error) {
        setMessage({ type: "error", text: result.error });
      } else {
        setMessage({ type: "success", text: "Payment reminder sent." });
      }
    });
  }

  function sendProposalFollowUp() {
    setMessage(null);
    startTransition(async () => {
      const result = await sendProposalFollowUpAction(clientId);
      if ("error" in result && result.error) {
        setMessage({ type: "error", text: result.error });
      } else {
        setMessage({ type: "success", text: "Proposal follow-up sent." });
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send reminders</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && (
          <p
            className={
              message.type === "success"
                ? "text-sm text-emerald-600"
                : "text-sm text-red-600"
            }
          >
            {message.text}
          </p>
        )}

        {(isOverdue || amount) && (
          <div className="flex flex-wrap items-center gap-2">
            {emailConfigured && invoiceId ? (
              <Button
                size="sm"
                onClick={sendPaymentReminder}
                disabled={!clientEmail || isPending}
              >
                <Send className="h-4 w-4" />
                {isPending ? "Sending..." : "Send payment reminder"}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => openMailto(paymentTemplate)}
                disabled={!clientEmail}
              >
                <Mail className="h-4 w-4" />
                Payment reminder (mailto)
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => copyTemplate("payment", paymentTemplate)}
            >
              <Copy className="h-4 w-4" />
              {copied === "payment" ? "Copied!" : "Copy text"}
            </Button>
            {!clientEmail && (
              <span className="text-xs text-zinc-500">Add client email to send</span>
            )}
            {!emailConfigured && clientEmail && (
              <span className="text-xs text-zinc-500">
                Configure Resend in Settings for one-click send
              </span>
            )}
          </div>
        )}

        {showProposalFollowUp && (
          <div className="flex flex-wrap items-center gap-2">
            {emailConfigured ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={sendProposalFollowUp}
                disabled={!clientEmail || isPending}
              >
                <Send className="h-4 w-4" />
                {isPending ? "Sending..." : "Send proposal follow-up"}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openMailto(proposalTemplate)}
                disabled={!clientEmail}
              >
                <Mail className="h-4 w-4" />
                Proposal follow-up (mailto)
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => copyTemplate("proposal", proposalTemplate)}
            >
              <Copy className="h-4 w-4" />
              {copied === "proposal" ? "Copied!" : "Copy text"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
