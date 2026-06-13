"use server";

import { revalidatePath } from "next/cache";
import { LeadSource, PipelineStage } from "@/generated/prisma/client";
import {
  createClient,
  deleteClient,
  getClientById,
  updateClient,
  updateClientStage,
  type CreateClientInput,
  type UpdateClientInput,
} from "@/lib/queries/clients";
import {
  syncClientFollowUpCalendar,
  syncClientDeadlineCalendar,
} from "@/lib/google-calendar";
import { getIntegrationStatus } from "@/lib/integrations";

function parseOptionalNumber(value: FormDataEntryValue | null): number | undefined {
  if (!value || value === "") return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
}

function parseOptionalDate(value: FormDataEntryValue | null): Date | undefined {
  if (!value || value === "") return undefined;
  return new Date(String(value));
}

function parseLeadSource(value: FormDataEntryValue | null): LeadSource | undefined {
  if (!value || value === "") return undefined;
  return value as LeadSource;
}

export async function createClientAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { error: "Name is required" };
  }

  const input: CreateClientInput = {
    name,
    email: String(formData.get("email") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    service: String(formData.get("service") ?? "").trim() || undefined,
    source: parseLeadSource(formData.get("source")),
    expectedValue: parseOptionalNumber(formData.get("expectedValue")),
    nextFollowUp: parseOptionalDate(formData.get("nextFollowUp")),
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  };

  const client = await createClient(input);

  const { appUrl } = getIntegrationStatus();
  try {
    const followUpEventId = await syncClientFollowUpCalendar({
      clientId: client.id,
      clientName: client.name,
      nextFollowUp: client.nextFollowUp,
      existingEventId: null,
      appUrl,
    });
    const deadlineEventId = await syncClientDeadlineCalendar({
      clientId: client.id,
      clientName: client.name,
      projectDeadline: client.projectDeadline,
      existingEventId: null,
      appUrl,
    });
    if (followUpEventId || deadlineEventId) {
      await updateClient(client.id, {
        googleFollowUpEventId: followUpEventId,
        googleDeadlineEventId: deadlineEventId,
      });
    }
  } catch (err) {
    console.error("Calendar sync on create failed:", err);
  }

  revalidatePath("/");
  revalidatePath("/pipeline");
  return { success: true };
}

export async function updateClientAction(id: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { error: "Name is required" };
  }

  const existing = await getClientById(id);
  if (!existing) {
    return { error: "Client not found" };
  }

  const input: UpdateClientInput = {
    name,
    email: String(formData.get("email") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    service: String(formData.get("service") ?? "").trim() || undefined,
    source: parseLeadSource(formData.get("source")),
    expectedValue: parseOptionalNumber(formData.get("expectedValue")),
    nextFollowUp: parseOptionalDate(formData.get("nextFollowUp")),
    projectDeadline: parseOptionalDate(formData.get("projectDeadline")),
    notes: String(formData.get("notes") ?? "").trim() || undefined,
    followUpCadenceDays: parseOptionalNumber(formData.get("followUpCadenceDays")),
    stage: (formData.get("stage") as PipelineStage) || undefined,
  };

  const updated = await updateClient(id, input);

  const { appUrl } = getIntegrationStatus();
  try {
    const followUpEventId = await syncClientFollowUpCalendar({
      clientId: id,
      clientName: updated.name,
      nextFollowUp: updated.nextFollowUp,
      existingEventId: existing.googleFollowUpEventId,
      appUrl,
    });
    const deadlineEventId = await syncClientDeadlineCalendar({
      clientId: id,
      clientName: updated.name,
      projectDeadline: updated.projectDeadline,
      existingEventId: existing.googleDeadlineEventId,
      appUrl,
    });

    if (
      followUpEventId !== existing.googleFollowUpEventId ||
      deadlineEventId !== existing.googleDeadlineEventId
    ) {
      await updateClient(id, {
        googleFollowUpEventId: followUpEventId,
        googleDeadlineEventId: deadlineEventId,
      });
    }
  } catch (err) {
    console.error("Calendar sync on update failed:", err);
  }

  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/clients/${id}`);
  return { success: true };
}

export async function updateClientStageAction(id: string, stage: PipelineStage) {
  await updateClientStage(id, stage);
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath(`/clients/${id}`);
  return { success: true };
}

export async function deleteClientAction(id: string) {
  await deleteClient(id);
  revalidatePath("/");
  revalidatePath("/pipeline");
  return { success: true };
}
