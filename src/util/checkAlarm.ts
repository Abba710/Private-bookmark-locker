import { useAnalyticsEventsStore } from "@/storage/statelibrary";
import {
  buildAnalyticsBatch,
  ensureStoreHydrated,
} from "@/service/analytics/background-analytics";

const ALARM_NAME = "analytics-alarm";

export async function ensureAlarm(): Promise<void> {
  const existing = await chrome.alarms.get(ALARM_NAME);
  if (!existing) {
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await ensureStoreHydrated(useAnalyticsEventsStore);

    const events = useAnalyticsEventsStore.getState().events.slice(0, 25);

    if (events.length > 0) await buildAnalyticsBatch(events);
  }
});
