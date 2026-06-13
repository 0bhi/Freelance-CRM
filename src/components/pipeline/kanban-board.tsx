"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import type { SerializedClientWithInvoices } from "@/lib/serialize";
import { updateClientStageAction } from "@/lib/actions/clients";
import { formatCurrency, formatDate, formatStageLabel } from "@/lib/format";
import { STAGE_COLORS } from "@/lib/stage-colors";
import {
  isFollowUpDue,
  hasOverdueInvoice,
  hasPendingInvoice,
  PIPELINE_STAGES,
} from "@/lib/rules";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type KanbanBoardProps = {
  clients: SerializedClientWithInvoices[];
};

export function KanbanBoard({ clients: initialClients }: KanbanBoardProps) {
  const [clients, setClients] = useState(initialClients);
  const [, startTransition] = useTransition();

  const clientsByStage = PIPELINE_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = clients.filter((c) => c.stage === stage);
      return acc;
    },
    {} as Record<(typeof PIPELINE_STAGES)[number], SerializedClientWithInvoices[]>,
  );

  function onDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStage = destination.droppableId as (typeof PIPELINE_STAGES)[number];
    const client = clients.find((c) => c.id === draggableId);
    if (!client || client.stage === newStage) return;

    const previousClients = clients;
    setClients((prev) =>
      prev.map((c) => (c.id === draggableId ? { ...c, stage: newStage } : c)),
    );

    startTransition(async () => {
      try {
        await updateClientStageAction(draggableId, newStage);
      } catch {
        setClients(previousClients);
      }
    });
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-6">
        {PIPELINE_STAGES.map((stage) => {
          const colors = STAGE_COLORS[stage];
          const count = clientsByStage[stage].length;
          return (
            <div
              key={stage}
              className={cn(
                "flex w-72 shrink-0 flex-col rounded-xl border",
                colors.column,
              )}
            >
              <div className="border-b border-white/60 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", colors.dot)} />
                  <h3 className={cn("text-sm font-semibold", colors.header)}>
                    {formatStageLabel(stage)}
                  </h3>
                  <span className="ml-auto rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-600 shadow-sm">
                    {count}
                  </span>
                </div>
              </div>
              <Droppable droppableId={stage}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      "flex min-h-[280px] flex-1 flex-col gap-2.5 p-3",
                      snapshot.isDraggingOver && "bg-white/40",
                    )}
                  >
                    {clientsByStage[stage].map((client, index) => (
                      <Draggable key={client.id} draggableId={client.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            style={dragProvided.draggableProps.style as React.CSSProperties}
                            className={cn(
                              "rounded-lg border border-slate-200/60 bg-slate-50/90 p-3 shadow-sm transition-all hover:border-indigo-200/80 hover:shadow-md",
                              dragSnapshot.isDragging &&
                                "rotate-1 shadow-lg ring-2 ring-indigo-400/30",
                            )}
                          >
                            <Link href={`/clients/${client.id}`} className="block space-y-2.5">
                              <div className="flex items-start gap-2.5">
                                <Avatar name={client.name} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-slate-900 hover:text-indigo-600">
                                    {client.name}
                                  </p>
                                  {client.service && (
                                    <p className="truncate text-xs text-slate-500">
                                      {client.service}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {client.expectedValue && (
                                  <Badge variant="secondary">
                                    {formatCurrency(Number(client.expectedValue))}
                                  </Badge>
                                )}
                                {isFollowUpDue(client) && (
                                  <Badge variant="warning">
                                    Follow-up
                                    {client.nextFollowUp
                                      ? ` ${formatDate(client.nextFollowUp)}`
                                      : ""}
                                  </Badge>
                                )}
                                {hasOverdueInvoice(client.invoices) && (
                                  <Badge variant="destructive">Overdue</Badge>
                                )}
                                {!hasOverdueInvoice(client.invoices) &&
                                  hasPendingInvoice(client.invoices) && (
                                    <Badge variant="warning">Pending</Badge>
                                  )}
                              </div>
                            </Link>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                    {count === 0 && !snapshot.isDraggingOver && (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200/80 py-8">
                        <p className="text-xs text-slate-400">Drop here</p>
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
