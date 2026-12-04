import { useEffect, useState } from "preact/hooks";
import { supabase } from "@/service/supabase";
import { usePromotionEventStore } from "@/storage/statelibrary";
import type { promoEventTypes } from "@/types/types";

function isActive(event: promoEventTypes | null): event is promoEventTypes {
  if (!event) return false;
  return new Date(event.expires_at).getTime() > Date.now();
}

export function usePromotionEvent() {
  const storedEvent = usePromotionEventStore((state) => state.promoEvent);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      const cached = usePromotionEventStore.getState().promoEvent;

      if (isActive(cached)) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("promotion_events")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error("promotion_events fetch failed", error);
      }

      if (data) {
        usePromotionEventStore
          .getState()
          .setPromoEvent(data as promoEventTypes);
      }

      setIsLoading(false);
    };

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  const promoEvent = isActive(storedEvent) ? storedEvent : null;

  return { promoEvent, hasEvent: promoEvent !== null, isLoading };
}
