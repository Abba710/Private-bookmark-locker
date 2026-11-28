/**
Tracks only the user's interaction funnel and product usage events.
This function does NOT collect or transmit bookmark data, tab URLs,
page content, browsing history, folder names, or any other personal
browsing information.
Only predefined analytics events and their explicitly allowed
parameters are sent to Google Analytics.
*/

import {
  useUserStore,
  useSubscribePlanStore,
  useAnalyticsEventsStore,
} from "@/storage/statelibrary";
import { getClientId } from "@/util/get-client-id";
import { getSessionInfo } from "@/util/get-session-number";
import type { eventTypes } from "@/types/types";

export function trackEvent(name: string): void {
  void (async () => {
    const session_info = await getSessionInfo();
    const { installed_at } = await chrome.storage.local.get("installed_at");

    const user_type = useSubscribePlanStore.getState().isPro ? "PRO" : "free";

    const event: eventTypes = {
      name,
      params: {
        session_id: String(session_info.session_id),
        session_number: String(session_info.session_number),
        app_version: chrome.runtime.getManifest().version,
        days_since_install: String(
          Math.floor((Date.now() - Number(installed_at)) / 86400000),
        ),
        user_type,
        timestamp_micros: String(Date.now() * 1000),
      },
    };

    useAnalyticsEventsStore.getState().setEvents(event);
    const events = useAnalyticsEventsStore.getState().events;

    if (events.length >= 10) {
      buildAnalyticsBatch(events);
    }
  })();
}

async function buildAnalyticsBatch(events: eventTypes[]) {
  const client_id = await getClientId();
  const user_id = useUserStore.getState()?.user?.id ?? undefined;
  const payload = {
    client_id,
    user_id,
    events,
  };
  console.log("payload: ", payload);
}
