import { db } from "@/lib/db";
import type { LeadSource, PipelineStage, Prisma } from "@/generated/prisma/client";

export type ClientWithInvoices = Prisma.ClientGetPayload<{
  include: { invoices: true };
}>;

export async function getAllClients(): Promise<ClientWithInvoices[]> {
  return db.client.findMany({
    include: { invoices: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getClientsByStage(): Promise<ClientWithInvoices[]> {
  return db.client.findMany({
    include: { invoices: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getClientById(id: string): Promise<ClientWithInvoices | null> {
  return db.client.findUnique({
    where: { id },
    include: { invoices: { orderBy: { dueDate: "desc" } } },
  });
}

export type CreateClientInput = {
  name: string;
  email?: string;
  phone?: string;
  service?: string;
  source?: LeadSource;
  expectedValue?: number;
  nextFollowUp?: Date;
  notes?: string;
  projectDeadline?: Date;
  followUpCadenceDays?: number;
};

export async function createClient(input: CreateClientInput) {
  return db.client.create({
    data: {
      name: input.name,
      email: input.email || null,
      phone: input.phone || null,
      service: input.service || null,
      source: input.source || null,
      expectedValue: input.expectedValue ?? null,
      nextFollowUp: input.nextFollowUp ?? null,
      notes: input.notes || null,
      projectDeadline: input.projectDeadline ?? null,
      followUpCadenceDays: input.followUpCadenceDays ?? 5,
    },
    include: { invoices: true },
  });
}

export type UpdateClientInput = Partial<CreateClientInput> & {
  stage?: PipelineStage;
  googleFollowUpEventId?: string | null;
  googleDeadlineEventId?: string | null;
};

export async function updateClient(id: string, input: UpdateClientInput) {
  return db.client.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.email !== undefined && { email: input.email || null }),
      ...(input.phone !== undefined && { phone: input.phone || null }),
      ...(input.service !== undefined && { service: input.service || null }),
      ...(input.source !== undefined && { source: input.source || null }),
      ...(input.expectedValue !== undefined && { expectedValue: input.expectedValue }),
      ...(input.nextFollowUp !== undefined && { nextFollowUp: input.nextFollowUp }),
      ...(input.notes !== undefined && { notes: input.notes || null }),
      ...(input.projectDeadline !== undefined && { projectDeadline: input.projectDeadline }),
      ...(input.followUpCadenceDays !== undefined && {
        followUpCadenceDays: input.followUpCadenceDays,
      }),
      ...(input.stage !== undefined && { stage: input.stage }),
      ...(input.googleFollowUpEventId !== undefined && {
        googleFollowUpEventId: input.googleFollowUpEventId,
      }),
      ...(input.googleDeadlineEventId !== undefined && {
        googleDeadlineEventId: input.googleDeadlineEventId,
      }),
    },
    include: { invoices: true },
  });
}

export async function updateClientStage(id: string, stage: PipelineStage) {
  return db.client.update({
    where: { id },
    data: { stage },
    include: { invoices: true },
  });
}

export async function deleteClient(id: string) {
  return db.client.delete({ where: { id } });
}
