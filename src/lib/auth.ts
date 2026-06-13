import { cookies } from "next/headers";

export const AUTH_COOKIE = "crm_auth";

export function isAuthEnabled(): boolean {
  return Boolean(process.env.APP_PASSWORD);
}

export async function isAuthenticated(): Promise<boolean> {
  if (!isAuthEnabled()) return true;
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE)?.value === process.env.APP_PASSWORD;
}
