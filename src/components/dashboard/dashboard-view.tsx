import Link from "next/link";
import type { DashboardStats } from "@/lib/queries/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/layout/page-header";
import {
  ArrowRight,
  MessageSquare,
  FileText,
  IndianRupee,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const actionBadgeVariant = {
  overdue_invoice: "destructive",
  lead_reply: "warning",
  proposal_followup: "warning",
  waiting_on_client: "secondary",
} as const;

const actionLabels = {
  overdue_invoice: "Overdue invoice",
  lead_reply: "Lead reply",
  proposal_followup: "Proposal follow-up",
  waiting_on_client: "Waiting on client",
} as const;

type StatCardProps = {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  accent: string;
  iconBg: string;
  valueClass?: string;
};

function StatCard({ title, value, icon, accent, iconBg, valueClass }: StatCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className={cn("h-1", accent)} />
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-500">{title}</CardTitle>
        <div className={cn("rounded-lg p-2", iconBg)}>{icon}</div>
      </CardHeader>
      <CardContent>
        <p className={cn("text-3xl font-bold tracking-tight text-slate-900", valueClass)}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export function DashboardView({ stats }: { stats: DashboardStats }) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your daily command center — leads to reply, proposals to chase, and cash that's overdue."
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard
          title="Leads need reply"
          value={stats.leadsNeedReply}
          accent="bg-amber-500"
          iconBg="bg-amber-50"
          icon={<MessageSquare className="h-4 w-4 text-amber-600" />}
        />
        <StatCard
          title="Proposals need follow-up"
          value={stats.proposalsNeedFollowUp}
          accent="bg-violet-500"
          iconBg="bg-violet-50"
          icon={<FileText className="h-4 w-4 text-violet-600" />}
        />
        <StatCard
          title="Overdue amount"
          value={stats.overdueTotalFormatted}
          accent="bg-red-500"
          iconBg="bg-red-50"
          valueClass="text-red-600"
          icon={<IndianRupee className="h-4 w-4 text-red-600" />}
        />
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Today&apos;s actions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {stats.actions.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              </div>
              <p className="font-medium text-slate-700">All caught up</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                No urgent actions today. Add a new lead or check the pipeline to stay on top of
                things.
              </p>
            </div>
          ) : (
            <ul>
              {stats.actions.map((action) => (
                <li key={`${action.clientId}-${action.type}`} className="border-b border-slate-100 last:border-0">
                  <Link
                    href={`/clients/${action.clientId}`}
                    className="group flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar name={action.clientName} size="sm" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-slate-900 group-hover:text-indigo-600">
                            {action.clientName}
                          </p>
                          <Badge variant={actionBadgeVariant[action.type]}>
                            {actionLabels[action.type]}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-sm text-slate-500">{action.label}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
