import { useState, useEffect } from "preact/hooks";
import {
  usePremiumModalStore,
  useSubscribePlanStore,
} from "@/storage/statelibrary";
import {
  Zap,
  Globe,
  Folder,
  MousePointer2,
  X,
  Loader2,
  CheckCircle2,
  Database,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BuyButton } from "@/components/premium/buyButton";
import { trackEvent } from "@/service/analytics/analytics";
import { usePromotionEvent } from "@/hooks/usePromotionEvent";

interface UpgradeToProModalProps {
  upgrade: () => Promise<void> | void;
  logIn: () => void;
}

type CheckStatus = "checking" | "success" | "cooldown" | "idle";

const BASE_PRICE = 3;

const DISMISS_LABELS = {
  true: chrome.i18n.getMessage("app_premium_btn_later"),
  false: chrome.i18n.getMessage("app_premium_btn_no_thanks"),
};

function formatPrice(value: number) {
  return `${value.toFixed(2).replace(/\.00$/, "")}$`;
}

function getCheckStatus(
  isChecking: boolean,
  isPro: boolean,
  cooldown: number,
): CheckStatus {
  if (isChecking) return "checking";
  if (isPro) return "success";
  if (cooldown > 0) return "cooldown";
  return "idle";
}

/**
 * UpgradeToProModal Component
 * Compact premium upgrade UI with promo offer and subscription status check.
 */
export default function UpgradeToProModal({
  upgrade,
  logIn,
}: UpgradeToProModalProps) {
  const { premiumModalOpen, setPremiumModalOpen } = usePremiumModalStore();
  const isPro = useSubscribePlanStore((state) => state.isPro);
  const { promoEvent } = usePromotionEvent();

  // UI States
  const [hasClickedBuy, setHasClickedBuy] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Promo data (null-safe)
  const hasPromo = !isPro && promoEvent !== null;
  const discount = promoEvent?.discount ?? 0;
  const promoCode = promoEvent?.promocode ?? "";

  const showCode = hasPromo && promoCode !== "";
  const activeDiscount = hasPromo ? discount : 0;
  const finalPrice = (BASE_PRICE * (100 - activeDiscount)) / 100;

  const checkStatus = getCheckStatus(isChecking, isPro, cooldown);
  const dismissLabel =
    DISMISS_LABELS[String(hasClickedBuy) as "true" | "false"];

  const closeModal = () => {
    trackEvent("close_premium_modal");
    setPremiumModalOpen(false);
  };

  // Reset internal states when modal is closed
  useEffect(() => {
    if (!premiumModalOpen) {
      const timer = setTimeout(() => {
        setHasClickedBuy(false);
        setCooldown(0);
        setIsChecking(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [premiumModalOpen]);

  // Automatically close modal if user is detected as Pro
  useEffect(() => {
    if (isPro && premiumModalOpen) {
      const timer = setTimeout(() => setPremiumModalOpen(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [isPro, premiumModalOpen, setPremiumModalOpen]);

  // Handle the retry cooldown timer
  useEffect(() => {
    let interval: any;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldown]);

  // Switch UI to "Check status" mode after external checkout
  const handleBuySuccess = () => {
    setHasClickedBuy(true);
  };

  // Verification callback for BuyButton
  const handleCheckAndUpgrade = async (): Promise<boolean> => {
    try {
      await upgrade();
      const currentStatus = useSubscribePlanStore.getState().isPro;
      if (currentStatus) {
        trackEvent("purchased");
      }
      return currentStatus;
    } catch (e) {
      console.error("Error checking subscription:", e);
      return false;
    }
  };

  // Manual status refresh logic
  const handleCheckStatus = async () => {
    if (cooldown > 0 || isChecking) return;
    setIsChecking(true);
    try {
      await upgrade();
    } catch (err) {
      console.error("Check status error:", err);
    } finally {
      setIsChecking(false);
      setCooldown(5);
    }
  };
  // Map of premium features for the list
  const features = [
    {
      icon: <Folder className="w-4 h-4 text-indigo-400" />,
      text: chrome.i18n.getMessage("app_premium_feature_unlimited"),
    },
    {
      icon: <Globe className="w-4 h-4 text-pink-400" />,
      text: chrome.i18n.getMessage("app_premium_feature_sync"),
    },
    {
      icon: <Database className="w-4 h-4 text-emerald-400" />,
      text: chrome.i18n.getMessage("app_premium_feature_data"),
      subFeatures: [
        chrome.i18n.getMessage("app_premium_feature_data_sub1"),
        chrome.i18n.getMessage("app_premium_feature_data_sub3"),
        chrome.i18n.getMessage("app_premium_feature_data_sub4"),
      ],
    },
    {
      icon: <MousePointer2 className="w-4 h-4 text-purple-400" />,
      text: chrome.i18n.getMessage("app_premium_feature_toolkit"),
      subFeatures: [
        chrome.i18n.getMessage("app_premium_feature_toolkit_sub1"),
        chrome.i18n.getMessage("app_premium_feature_toolkit_sub2"),
        chrome.i18n.getMessage("app_premium_feature_toolkit_sub3"),
      ],
    },
  ];

  // Content of the status button, picked by status key
  const checkContent = {
    checking: (
      <span className="flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        {chrome.i18n.getMessage("app_premium_btn_checking")}
      </span>
    ),
    success: (
      <span className="flex items-center justify-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-green-400" />
        {chrome.i18n.getMessage("app_premium_btn_success")}
      </span>
    ),
    cooldown: (
      <span>
        {`${chrome.i18n.getMessage("app_premium_btn_retry")} ${String(cooldown)}`}
      </span>
    ),
    idle: (
      <span className="flex items-center justify-center gap-2">
        {chrome.i18n.getMessage("app_premium_btn_check_status")}
        <Zap className="w-4 h-4" />
      </span>
    ),
  };

  return (
    <AnimatePresence>
      {premiumModalOpen && (
        <div className="ds-section ds-section-marker h-full">
          <div className="fixed inset-0 bg-[var(--ds-bg)] backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0"
              onClick={closeModal}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 350, damping: 30 }}
              className="ds-tpl-login relative w-full max-w-[360px]"
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 text-indigo-400 opacity-[0.08] blur-[60px] rounded-full pointer-events-none" />

              <div className="ds-login-card relative max-h-[95vh] overflow-y-auto custom-scrollbar !p-5 !gap-3">
                <button
                  onClick={closeModal}
                  className="absolute top-3 cursor-pointer right-3 p-1.5 text-zinc-500 hover:text-white hover:bg-white/5 rounded-full transition-colors"
                  aria-label={chrome.i18n.getMessage(
                    "app_premium_btn_no_thanks",
                  )}
                >
                  <X size={16} />
                </button>

                <div className="ds-login-header !mb-0">
                  <h2 className="ds-login-title !text-lg">
                    {chrome.i18n.getMessage("app_premium_title")}{" "}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                      {chrome.i18n.getMessage("app_premium_pro_power")}
                    </span>
                  </h2>
                  <p className="ds-login-sub !text-xs">
                    {chrome.i18n.getMessage("app_premium_subtitle")}
                  </p>
                </div>

                {/* Features list */}
                <div className="w-full space-y-1.5">
                  {features.map((feature, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white/[0.04] border border-white/5"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 rounded-md bg-[#1a1a1a] border border-white/5">
                          {feature.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-semibold text-xs leading-7">
                            {feature.text}
                          </h3>
                          {feature.subFeatures && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {feature.subFeatures.map((sub, sIdx) => (
                                <span
                                  key={sIdx}
                                  className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-medium text-indigo-300"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer Actions */}
                <div className="w-full flex flex-col items-center justify-center space-y-2">
                  {hasPromo && (
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-lg text-zinc-500 line-through">
                        {formatPrice(BASE_PRICE)}{" "}
                        {chrome.i18n.getMessage("app_premium_promo_auto")}
                      </span>
                      <span className="text-lg font-bold text-white">
                        {formatPrice(finalPrice)}
                      </span>
                    </div>
                  )}

                  {!hasClickedBuy && (
                    <BuyButton
                      className="btn btn--primary"
                      promocode={showCode ? promoCode : undefined}
                      onBuyClick={() => {
                        trackEvent("checkout_started");
                        handleBuySuccess();
                      }}
                      logIn={logIn}
                      checkSubscription={handleCheckAndUpgrade}
                    >
                      <span className="flex p-1 items-center justify-center gap-2">
                        {chrome.i18n.getMessage("app_premium_btn_upgrade", [
                          formatPrice(finalPrice),
                        ])}
                        <Zap className="w-4 h-4 fill-white/50" />
                      </span>
                    </BuyButton>
                  )}

                  {hasClickedBuy && (
                    <button
                      onClick={handleCheckStatus}
                      disabled={cooldown > 0 || isChecking || isPro}
                      className="btn btn--primary"
                    >
                      {checkContent[checkStatus]}
                    </button>
                  )}

                  <p
                    onClick={closeModal}
                    className="ds-text-tertiary !text-xs text-center cursor-pointer hover:text-white transition-colors"
                  >
                    {dismissLabel}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
