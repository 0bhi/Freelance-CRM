import { NextResponse } from "next/server";
import { runOverdueEscalation } from "@/lib/escalation";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 });
  }

  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runOverdueEscalation();
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  return GET(request);
}
