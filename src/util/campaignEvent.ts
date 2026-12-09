export async function setCampaignEvent(searchParams?: URLSearchParams) {
  console.log("searchParams:", searchParams);
  console.log("typeof get:", typeof searchParams?.get);
  console.log("constructor:", searchParams?.constructor?.name);
  const stored = await chrome.storage.local.get([
    "utm_source",
    "utm_medium",
    "utm_campaign",
  ]);

  if (searchParams) {
    const utm_source =
      stored.utm_source || searchParams.get("utm_source") || "chrome_web_store";

    const utm_medium =
      stored.utm_medium || searchParams.get("utm_medium") || "organic";

    const utm_campaign =
      stored.utm_campaign || searchParams.get("utm_campaign") || "base";

    await chrome.storage.local.set({
      utm_source,
      utm_medium,
      utm_campaign,
    });
  } else {
    await chrome.storage.local.set({
      utm_source: stored.utm_source ?? "chrome_web_store",
      utm_medium: stored.utm_medium ?? "organic",
      utm_campaign: stored.utm_campaign ?? "base",
    });
  }
}

export async function getCampaignEvent() {
  const {
    utm_source,
    utm_medium,
    utm_campaign,
  }: {
    utm_source: string;
    utm_medium: string;
    utm_campaign?: string;
  } = await chrome.storage.local.get([
    "utm_source",
    "utm_medium",
    "utm_campaign",
  ]);

  return {
    utm_source,
    utm_medium,
    utm_campaign,
  };
}
