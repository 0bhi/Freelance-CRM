import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getClientById } from "@/lib/queries/clients";
import { serializeClient } from "@/lib/serialize";
import { ClientEditForm } from "@/components/clients/client-edit-form";
import { InvoiceSection } from "@/components/invoices/invoice-section";
import { ReminderButtons } from "@/components/invoices/reminder-buttons";
import { needsProposalFollowUp } from "@/lib/rules";
import { PipelineStage } from "@/generated/prisma/client";
import { formatCurrency, formatStageLabel } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { getPaymentsConfigured } from "@/lib/integrations";
import { isEmailConfigured } from "@/lib/email/send";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ClientDetailPage({ params }: PageProps) {
  const { id } = await params;
  const rawClient = await getClientById(id);

  if (!rawClient) {
    notFound();
  }

  const client = serializeClient(rawClient);

  const showProposalFollowUp =
    client.stage === PipelineStage.PROPOSAL_SENT && needsProposalFollowUp(client);

  const emailConfigured = isEmailConfigured();
  const paymentsConfigured = getPaymentsConfigured();

  return (
    <div className="space-y-6">
      <Link
        href="/pipeline"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to pipeline
      </Link>

      <Card className="overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600" />
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={client.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {client.name}
                </h1>
                <Badge variant="secondary">{formatStageLabel(client.stage)}</Badge>
              </div>
              {client.service && (
                <p className="mt-1 text-sm text-slate-500">{client.service}</p>
              )}
              {client.expectedValue && (
                <p className="mt-1 text-sm font-medium text-indigo-600">
                  {formatCurrency(Number(client.expectedValue))} expected
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ClientEditForm client={client} />
        <div className="space-y-4">
          {showProposalFollowUp && (
            <ReminderButtons
              clientId={client.id}
              clientName={client.name}
              clientEmail={client.email}
              service={client.service}
              showProposalFollowUp
              emailConfigured={emailConfigured}
            />
          )}
          <InvoiceSection
            client={client}
            emailConfigured={emailConfigured}
            paymentsConfigured={paymentsConfigured}
          />
        </div>
      </div>
    </div>
  );
}
