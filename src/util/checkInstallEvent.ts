import { trackEvent } from "@/service/analytics/analytics";

export async function checkInstalled() {
  const { isInstallEventSended } = await chrome.storage.local.get(
    "isInstallEventSended",
  );

  if (isInstallEventSended) return;

  trackEvent("app_install");

  await chrome.storage.local.set({
    isInstallEventSended: true,
  });
}
