import { trackEvent } from "@/service/analytics/analytics";
import {
  usePremiumModalStore,
  useSubscribePlanStore,
} from "@/storage/statelibrary";

export function handleCheckPremium(call_from: string) {
  const { isPro } = useSubscribePlanStore.getState();

  console.log("isPro:", isPro);
  console.log("event:", call_from);

  if (!isPro) {
    trackEvent(`${call_from}_show_modal`);
    usePremiumModalStore.getState().setPremiumModalOpen(true);
    return false;
  }

  trackEvent(call_from);
  return true;
}
