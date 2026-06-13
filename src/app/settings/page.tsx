import { getIntegrationStatus } from "@/lib/integrations";
import { isGoogleCalendarConnected } from "@/lib/google-calendar";
import { getAppSettings } from "@/lib/queries/settings";
import { SettingsView } from "@/components/settings/settings-view";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ connected?: string; error?: string }>;
};

export default async function SettingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const googleConnected = await isGoogleCalendarConnected();
  const settings = await getAppSettings();
  const status = getIntegrationStatus(googleConnected);

  const flash =
    params.connected === "google"
      ? "connected=google"
      : params.error
        ? `error=${params.error}`
        : null;

  return (
    <SettingsView
      status={status}
      googleConnected={googleConnected}
      googleConnectedAt={settings?.googleConnectedAt ?? null}
      flash={flash}
    />
  );
}
