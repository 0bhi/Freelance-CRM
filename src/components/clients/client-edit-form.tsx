"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SerializedClientWithInvoices } from "@/lib/serialize";
import { updateClientAction, deleteClientAction } from "@/lib/actions/clients";
import { formatStageLabel, formatSourceLabel } from "@/lib/format";
import { PIPELINE_STAGES } from "@/lib/rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
const SOURCES = ["LINKEDIN", "INSTAGRAM", "EMAIL", "REFERRAL", "OTHER"] as const;
const selectClass =
  "flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:border-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function toDateInput(date: Date | null | undefined): string {
  if (!date) return "";
  return new Date(date).toISOString().split("T")[0];
}

export function ClientEditForm({ client }: { client: SerializedClientWithInvoices }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateClientAction(client.id, formData);
    });
  }

  function handleDelete() {
    if (!confirm("Delete this client and all invoices?")) return;
    startTransition(async () => {
      await deleteClientAction(client.id);
      router.push("/pipeline");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Client details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input id="name" name="name" defaultValue={client.name} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stage">Stage</Label>
              <select
                id="stage"
                name="stage"
                defaultValue={client.stage}
                className={selectClass}
              >
                {PIPELINE_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {formatStageLabel(stage)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={client.email ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={client.phone ?? ""} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="service">Service</Label>
              <Input id="service" name="service" defaultValue={client.service ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="source">Source</Label>
              <select
                id="source"
                name="source"
                defaultValue={client.source ?? ""}
                className={selectClass}
              >
                <option value="">Select source</option>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {formatSourceLabel(source)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="expectedValue">Expected value (₹)</Label>
              <Input
                id="expectedValue"
                name="expectedValue"
                type="number"
                defaultValue={client.expectedValue ? Number(client.expectedValue) : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nextFollowUp">Next follow-up</Label>
              <Input
                id="nextFollowUp"
                name="nextFollowUp"
                type="date"
                defaultValue={toDateInput(client.nextFollowUp)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="projectDeadline">Project deadline</Label>
              <Input
                id="projectDeadline"
                name="projectDeadline"
                type="date"
                defaultValue={toDateInput(client.projectDeadline)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="followUpCadenceDays">Follow-up cadence (days)</Label>
            <Input
              id="followUpCadenceDays"
              name="followUpCadenceDays"
              type="number"
              min="1"
              defaultValue={client.followUpCadenceDays}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" defaultValue={client.notes ?? ""} rows={4} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={isPending}>
              Delete client
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
