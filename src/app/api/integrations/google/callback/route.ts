import { NextResponse } from "next/server";
import { exchangeGoogleCode } from "@/lib/google-calendar";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  if (error) {
    return NextResponse.redirect(`${appUrl}/settings?error=google_denied`);
  }

  if (!code) {
    return NextResponse.redirect(`${appUrl}/settings?error=google_no_code`);
  }

  try {
    await exchangeGoogleCode(code);
    return NextResponse.redirect(`${appUrl}/settings?connected=google`);
  } catch {
    return NextResponse.redirect(`${appUrl}/settings?error=google_failed`);
  }
}
