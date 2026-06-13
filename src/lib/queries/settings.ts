import { db } from "@/lib/db";

export async function getAppSettings() {
  return db.appSettings.findUnique({ where: { id: "default" } });
}

export async function ensureAppSettings() {
  return db.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });
}
