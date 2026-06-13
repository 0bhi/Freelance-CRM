import { NextResponse } from "next/server";
import { getGoogleAuthUrl } from "@/lib/google-calendar";

export async function GET() {
  const url = getGoogleAuthUrl();
  if (!url) {
    return NextResponse.redirect(new URL("/settings?error=google_not_configured", process.env.APP_URL ?? "http://localhost:3000"));
  }
  return NextResponse.redirect(url);
}
