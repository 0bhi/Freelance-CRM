import { PipelineStage } from "@/generated/prisma/enums";

export const STAGE_COLORS: Record<
  (typeof PipelineStage)[keyof typeof PipelineStage],
  { dot: string; header: string; column: string }
> = {
  [PipelineStage.NEW_LEAD]: {
    dot: "bg-sky-500",
    header: "text-sky-700",
    column: "border-sky-200/60 bg-sky-50/40",
  },
  [PipelineStage.CONTACTED]: {
    dot: "bg-blue-500",
    header: "text-blue-700",
    column: "border-blue-200/60 bg-blue-50/40",
  },
  [PipelineStage.PROPOSAL_SENT]: {
    dot: "bg-violet-500",
    header: "text-violet-700",
    column: "border-violet-200/60 bg-violet-50/40",
  },
  [PipelineStage.WON]: {
    dot: "bg-indigo-500",
    header: "text-indigo-700",
    column: "border-indigo-200/60 bg-indigo-50/40",
  },
  [PipelineStage.ACTIVE]: {
    dot: "bg-emerald-500",
    header: "text-emerald-700",
    column: "border-emerald-200/60 bg-emerald-50/40",
  },
  [PipelineStage.WAITING_ON_CLIENT]: {
    dot: "bg-amber-500",
    header: "text-amber-700",
    column: "border-amber-200/60 bg-amber-50/40",
  },
  [PipelineStage.INVOICED]: {
    dot: "bg-orange-500",
    header: "text-orange-700",
    column: "border-orange-200/60 bg-orange-50/40",
  },
  [PipelineStage.PAID]: {
    dot: "bg-teal-500",
    header: "text-teal-700",
    column: "border-teal-200/60 bg-teal-50/40",
  },
  [PipelineStage.CLOSED]: {
    dot: "bg-slate-400",
    header: "text-slate-600",
    column: "border-slate-200/60 bg-slate-50/60",
  },
};
