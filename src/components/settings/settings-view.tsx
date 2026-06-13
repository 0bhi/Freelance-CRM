"use client";

import { useTransition } from "react";
import Link from "next/link";
import {
  Mail,
  CreditCard,
  Calendar,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Zap,
} from "lucide-react";
import type { IntegrationStatus } from "@/lib/integrations";
import {
  disconnectGoogleCalendarAction,
  runEscalationAction,
} from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

type SettingsViewProps = {
  status: IntegrationStatus;
  googleConnected: boolean;
  googleConnectedAt: Date | null;
  flash?: string | null;
};

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <Badge variant={ok ? "success" : "secondary"} className="gap-1">
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
      {label}
    </Badge>
  );
}

function IntegrationCard({
  title,
  description,
  icon,
  configured,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  configured: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex gap-3">
          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">{icon}</div>
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
        </div>
        <StatusBadge ok={configured} label={configured ? "Ready" : "Not configured"} />
      </CardHeader>
      {children && <CardContent className="pt-0">{children}</CardContent>}
    </Card>
  );
}

export function SettingsView({
  status,
  googleConnected,
  googleConnectedAt,
  flash,
}: SettingsViewProps) {
  const [isPending, startTransition] = useTransition();

  function handleDisconnectGoogle() {
    startTransition(async () => {
      await disconnectGoogleCalendarAction();
    });
  }

  function handleRunEscalation() {
    startTransition(async () => {
      await runEscalationAction();
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Integrations"
        description="Connect payments, email, and calendar to get paid faster and save time."
      />

      {flash === "connected=google" && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Google Calendar connected successfully.
        </div>
      )}
      {flash?.startsWith("error=") && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {{
            google_denied: "Google Calendar connection was cancelled.",
            google_failed: "Failed to connect Google Calendar.",
            google_not_configured: "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first.",
            google_no_code: "Google did not return an authorization code.",
          }[flash.replace("error=", "")] ?? "Something went wrong."}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <IntegrationCard
          title="Email (Resend)"
          description="Send invoices and payment reminders directly — no copy-paste."
          icon={<Mail className="h-5 w-5" />}
          configured={status.email}
        >
          <p className="text-sm text-slate-600">
            Set <code className="rounded bg-slate-100 px-1">RESEND_API_KEY</code> and{" "}
            <code className="rounded bg-slate-100 px-1">EMAIL_FROM</code> in your{" "}
            <code className="rounded bg-slate-100 px-1">.env</code> file.
          </p>
        </IntegrationCard>

        <IntegrationCard
          title="Payments"
          description="Auto-generate payment links when you create an invoice."
          icon={<CreditCard className="h-5 w-5" />}
          configured={status.stripe || status.razorpay}
        >
          <div className="space-y-2 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <span>Stripe</span>
              <StatusBadge ok={status.stripe} label={status.stripe ? "Active" : "Missing keys"} />
            </div>
            <div className="flex items-center justify-between">
              <span>Razorpay (INR)</span>
              <StatusBadge
                ok={status.razorpay}
                label={status.razorpay ? "Active" : "Missing keys"}
              />
            </div>
            <p className="pt-1 text-xs text-slate-500">
              INR invoices prefer Razorpay; other currencies use Stripe.
            </p>
          </div>
        </IntegrationCard>

        <IntegrationCard
          title="Google Calendar"
          description="Sync follow-ups, deadlines, and invoice due dates automatically."
          icon={<Calendar className="h-5 w-5" />}
          configured={status.googleCalendar}
        >
          <div className="flex flex-wrap items-center gap-3">
            {googleConnected ? (
              <>
                <p className="text-sm text-slate-600">
                  Connected
                  {googleConnectedAt && (
                    <> since {new Date(googleConnectedAt).toLocaleDateString()}</>
                  )}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDisconnectGoogle}
                  disabled={isPending}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <Button size="sm" asChild>
                <Link href="/api/integrations/google/auth">
                  <ExternalLink className="h-4 w-4" />
                  Connect Google Calendar
                </Link>
              </Button>
            )}
          </div>
        </IntegrationCard>

        <IntegrationCard
          title="Overdue escalation"
          description="Auto-send escalating reminders at 1, 7, and 14 days overdue."
          icon={<Zap className="h-5 w-5" />}
          configured={status.email}
        >
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Schedule a daily cron hit, or run manually:
            </p>
            <code className="block overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
              curl -H &quot;Authorization: Bearer $CRON_SECRET&quot; {status.appUrl}
              /api/cron/escalate-overdue
            </code>
            <Button size="sm" variant="secondary" onClick={handleRunEscalation} disabled={isPending || !status.email}>
              {isPending ? "Running..." : "Run escalation now"}
            </Button>
          </div>
        </IntegrationCard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Webhook URLs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600">
          <p>Add these in your Stripe / Razorpay dashboards to auto-mark invoices paid:</p>
          <ul className="space-y-1 font-mono text-xs">
            <li className={cn("rounded bg-slate-100 px-2 py-1", !status.stripe && "opacity-50")}>
              Stripe: {status.appUrl}/api/webhooks/stripe
            </li>
            <li className={cn("rounded bg-slate-100 px-2 py-1", !status.razorpay && "opacity-50")}>
              Razorpay: {status.appUrl}/api/webhooks/razorpay
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
