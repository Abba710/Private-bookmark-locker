import { getClientId } from "@/util/get-client-id";
import {
  useUserStore,
  useSubscribePlanStore,
  useAnalyticsEventsStore,
} from "@/storage/statelibrary";
import type { EventTypes, payloadTypes } from "@/types/types";
import { getSessionInfo } from "@/util/get-session-number";

const IS_DEV = import.meta.env.DEV;
const MEASUREMENT_ID = import.meta.env.VITE_MEASUREMENT_ID;
const API_SECRET = import.meta.env.VITE_GA_API_SECRET_KEY;
const GA_ENDPOINT = `https://www.google-analytics.com/${
  IS_DEV ? "debug/" : ""
}mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`;
import { getCampaignEvent } from "@/util/campaignEvent";
let isFlushing = false;

type AnalyticsStore = typeof useAnalyticsEventsStore;
type UserStore = typeof useUserStore;
type PlanStore = typeof useSubscribePlanStore;

export async function ensureStoreHydrated(
  store: AnalyticsStore | UserStore | PlanStore,
) {
  const persist = store.persist;
  if (!persist.hasHydrated()) await persist.rehydrate();
  return true;
}

export function addEvent(name: string, timestamp_micros: number): void {
  void (async () => {
    const session_info = await getSessionInfo();
    const { installed_at } = await chrome.storage.local.get("installed_at");

    const event: EventTypes = {
      name,
      params: {
        session_id: Number(session_info.session_id),
        c_session_number: Number(session_info.session_number),
        engagement_time_msec: 100,
        app_version: chrome.runtime.getManifest().version,
        days_since_install: Math.floor(
          (Date.now() - Number(installed_at)) / 86400000,
        ),
      },
      timestamp_micros,
    };

    await ensureStoreHydrated(useAnalyticsEventsStore);
    useAnalyticsEventsStore.getState().setEvents(event);
    const events = useAnalyticsEventsStore.getState().events;
    console.log(events);
    if (events.length >= 25) {
      try {
        await buildAnalyticsBatch(events.slice(0, 25));
      } catch (error) {
        console.log(error);
      }
    }
  })();
}

export async function buildAnalyticsBatch(events: EventTypes[]) {
  if (isFlushing) return;

  isFlushing = true;

  try {
    const client_id = await getClientId();
    await ensureStoreHydrated(useUserStore);

    const loggedin = Boolean(useUserStore.getState()?.user?.id ?? undefined);

    await ensureStoreHydrated(useSubscribePlanStore);
    const { utm_source, utm_medium, utm_campaign } = await getCampaignEvent();

    const user_type = useSubscribePlanStore.getState().isPro ? "PRO" : "free";

    const campaignEvent: EventTypes = {
      name: "campaign_details",
      params: {
        source: utm_source,
        medium: utm_medium,
        ...(utm_campaign ? { campaign: utm_campaign } : {}),
      },
    };

    events.unshift(campaignEvent);

    const payload = {
      client_id,
      events,
      user_properties: {
        loggedin: { value: String(loggedin) },
        user_type: { value: user_type },
      },
    };
    const ok = await fetchBatch(payload);

    if (!ok) return;
    useAnalyticsEventsStore.getState().clearEvents(events.length);
  } catch (error) {
    console.log("flush failed", error);
  } finally {
    isFlushing = false;
  }
}

async function fetchBatch(payload: payloadTypes) {
  console.log(payload);
  try {
    const response = await fetch(GA_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (IS_DEV) {
      try {
        const result = await response.json();
        console.log(
          "[analytics] validationMessages:",
          JSON.stringify(result.validationMessages ?? []),
        );
      } catch {
        console.log(response);
      }
    }

    return response.ok;
  } catch {
    return false;
  }
}
