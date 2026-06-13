import { getClientsByStage } from "@/lib/queries/clients";
import { serializeClients } from "@/lib/serialize";
import { KanbanBoard } from "@/components/pipeline/kanban-board";
import { PageHeader } from "@/components/layout/page-header";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  const clients = serializeClients(await getClientsByStage());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pipeline"
        description="Drag clients between stages as deals progress from lead to paid."
      />
      {clients.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300/80 bg-slate-50/60 py-20 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
            <Users className="h-6 w-6 text-indigo-600" />
          </div>
          <p className="font-medium text-slate-700">No clients yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Click &quot;Add lead&quot; above to create your first prospect.
          </p>
        </div>
      ) : (
        <KanbanBoard clients={clients} />
      )}
    </div>
  );
}
