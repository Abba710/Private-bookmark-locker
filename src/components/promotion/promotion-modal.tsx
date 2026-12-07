import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Copy,
  Check,
  Clock,
  Snowflake,
  Flower2,
  Sun,
  Leaf,
} from "lucide-react";
import { usePromotionEvent } from "@/hooks/usePromotionEvent";
import { trackEvent } from "@/service/analytics/analytics";

export type Season = "winter" | "spring" | "summer" | "autumn";

interface PromoModalProps {
  isPro: boolean;
  season?: Season;
  onClaim?: () => void;
}

export const THEMES = {
  winter: {
    Icon: Snowflake,
    particle: "❄",
    glow: "text-sky-400",
    badge: "bg-sky-400/10 text-sky-300 border-sky-400/20",
    gradientText: "from-sky-200 via-sky-300 to-indigo-400",
    button: "from-sky-500 to-indigo-500",
    buttonShadow: "shadow-[0_8px_24px_rgba(56,189,248,0.3)]",
    shadow: "shadow-[0_0_60px_rgba(56,189,248,0.16)]",
    unit: "border-sky-400/15 bg-sky-400/[0.06]",
    code: "border-sky-400/30 hover:bg-sky-400/10",
  },
  spring: {
    Icon: Flower2,
    particle: "✿",
    glow: "text-emerald-400",
    badge: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
    gradientText: "from-emerald-200 via-emerald-300 to-pink-400",
    button: "from-emerald-500 to-pink-500",
    buttonShadow: "shadow-[0_8px_24px_rgba(52,211,153,0.3)]",
    shadow: "shadow-[0_0_60px_rgba(52,211,153,0.16)]",
    unit: "border-emerald-400/15 bg-emerald-400/[0.06]",
    code: "border-emerald-400/30 hover:bg-emerald-400/10",
  },
  summer: {
    Icon: Sun,
    particle: "✦",
    glow: "text-amber-400",
    badge: "bg-amber-400/10 text-amber-300 border-amber-400/20",
    gradientText: "from-amber-200 via-amber-300 to-orange-400",
    button: "from-amber-500 to-orange-500",
    buttonShadow: "shadow-[0_8px_24px_rgba(251,191,36,0.3)]",
    shadow: "shadow-[0_0_60px_rgba(251,191,36,0.16)]",
    unit: "border-amber-400/15 bg-amber-400/[0.06]",
    code: "border-amber-400/30 hover:bg-amber-400/10",
  },
  autumn: {
    Icon: Leaf,
    particle: "❦",
    glow: "text-orange-400",
    badge: "bg-orange-400/10 text-orange-300 border-orange-400/20",
    gradientText: "from-orange-200 via-orange-300 to-red-400",
    button: "from-orange-500 to-red-500",
    buttonShadow: "shadow-[0_8px_24px_rgba(249,115,22,0.3)]",
    shadow: "shadow-[0_0_60px_rgba(249,115,22,0.16)]",
    unit: "border-orange-400/15 bg-orange-400/[0.06]",
    code: "border-orange-400/30 hover:bg-orange-400/10",
  },
};

export const SEASON_BY_MONTH: Season[] = [
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "autumn",
  "autumn",
  "autumn",
  "winter",
];

const COPY_LABELS = {
  true: chrome.i18n.getMessage("app_promo_copied"),
  false: chrome.i18n.getMessage("app_promo_copy"),
};

const UNIT_LABELS = {
  days: chrome.i18n.getMessage("app_promo_days"),
  hours: chrome.i18n.getMessage("app_promo_hours"),
  minutes: chrome.i18n.getMessage("app_promo_minutes"),
  seconds: chrome.i18n.getMessage("app_promo_seconds"),
};

const PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${(i * 7 + 5) % 100}%`,
  size: 10 + (i % 4) * 4,
  duration: 8 + (i % 5) * 1.5,
  delay: (i % 8) * 0.9,
}));

const CONTAINER_VARIANTS = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } },
};

const ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 300, damping: 26 },
  },
};

const STORAGE_KEY = "promo_modal_last_shown";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

async function canShowPromo() {
  try {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    const lastShown = Number(data[STORAGE_KEY] ?? 0);
    return Date.now() - lastShown >= WEEK_MS;
  } catch {
    return false;
  }
}

async function markPromoShown() {
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: Date.now() });
  } catch {
    // storage unavailable, skip
  }
}

export function useCountdown(expiresAt?: string | number | Date) {
  const target = expiresAt ? new Date(expiresAt).getTime() : 0;
  const [left, setLeft] = useState(() => Math.max(0, target - Date.now()));

  useEffect(() => {
    if (!target) return;
    setLeft(Math.max(0, target - Date.now()));
    const id = setInterval(() => {
      setLeft(Math.max(0, target - Date.now()));
    }, 1000);
    return () => clearInterval(id);
  }, [target]);

  const totalSeconds = Math.floor(left / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    active: target > 0 && left > 0,
    units: [
      { key: "days", value: pad(days), label: UNIT_LABELS.days },
      { key: "hours", value: pad(hours), label: UNIT_LABELS.hours },
      { key: "minutes", value: pad(minutes), label: UNIT_LABELS.minutes },
      { key: "seconds", value: pad(seconds), label: UNIT_LABELS.seconds },
    ],
  };
}

export default function PromoModalUi({
  isPro,
  season = SEASON_BY_MONTH[new Date().getMonth()],
  onClaim,
}: PromoModalProps) {
  const { promoEvent } = usePromotionEvent();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  const isEligible = !isPro && promoEvent !== null;
  const expiresAt = promoEvent?.expires_at;
  const promoCode = promoEvent?.promocode;
  const eventName = promoEvent?.event_name ?? "";
  const discount = promoEvent?.discount ?? 0;

  const countdown = useCountdown(expiresAt);

  const t = THEMES[season];
  const copyLabel = COPY_LABELS[String(copied) as "true" | "false"];
  const SeasonIcon = t.Icon;

  const onClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!isEligible) return;
    let cancelled = false;

    const check = async () => {
      const allowed = await canShowPromo();
      if (cancelled || !allowed) return;
      await markPromoShown();
      setOpen(true);
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [isEligible]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const handleCopy = async () => {
    if (!promoCode) return;
    try {
      await navigator.clipboard.writeText(promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleClaim = () => {
    onClaim?.();
    onClose();
  };

  if (!isEligible) return null;

  return (
    <AnimatePresence>
      {open && (
        <div className="ds-section ds-section-marker h-full">
          <div className="fixed inset-0 bg-[var(--ds-bg)] backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className="absolute inset-0"
              onClick={onClose}
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={eventName}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 350, damping: 30 }}
              className="ds-tpl-login relative w-full max-w-[420px]"
            >
              <div
                className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-40 opacity-[0.14] blur-[60px] rounded-full pointer-events-none ${t.glow} bg-current`}
              />

              <div
                className={`ds-login-card relative w-full overflow-hidden ${t.shadow}`}
              >
                <div
                  className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-current to-transparent opacity-60 pointer-events-none ${t.glow}`}
                />

                <div
                  className={`absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-48 rounded-full opacity-[0.12] blur-3xl pointer-events-none bg-current ${t.glow}`}
                />

                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {PARTICLES.map((p) => (
                    <motion.span
                      key={p.id}
                      className={`absolute top-0 opacity-0 ${t.glow}`}
                      style={{ left: p.left, fontSize: p.size }}
                      animate={{ y: ["-10%", "1400%"], opacity: [0, 0.45, 0] }}
                      transition={{
                        duration: p.duration,
                        delay: p.delay,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      {t.particle}
                    </motion.span>
                  ))}
                </div>

                <motion.div
                  variants={CONTAINER_VARIANTS}
                  initial="hidden"
                  animate="show"
                  className="relative flex w-full flex-col items-center text-center gap-5 px-1 py-3"
                >
                  <motion.div
                    variants={ITEM_VARIANTS}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium tracking-wide ${t.badge}`}
                  >
                    <SeasonIcon size={14} />
                    <span>{eventName}</span>
                  </motion.div>

                  <motion.div
                    variants={ITEM_VARIANTS}
                    className="flex flex-col items-center gap-1"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.035, 1] }}
                      transition={{
                        duration: 2.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className={`text-[88px] leading-none font-black tracking-tighter bg-gradient-to-br bg-clip-text text-transparent ${t.gradientText}`}
                    >
                      -{discount}%
                    </motion.div>

                    <p className="text-sm text-zinc-400">
                      {chrome.i18n.getMessage("app_promo_subtitle")}
                    </p>
                  </motion.div>

                  {countdown.active && (
                    <motion.div
                      variants={ITEM_VARIANTS}
                      className="flex w-full flex-col items-center gap-2.5"
                    >
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <Clock size={14} className={t.glow} />
                        <span>
                          {chrome.i18n.getMessage("app_promo_ends_in")}
                        </span>
                      </div>

                      <div className="grid w-full grid-cols-4 gap-2">
                        {countdown.units.map((unit) => (
                          <div
                            key={unit.key}
                            className={`flex flex-col items-center rounded-xl border py-2.5 ${t.unit}`}
                          >
                            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                              {unit.value}
                            </span>
                            <span className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                              {unit.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {promoCode && (
                    <motion.button
                      variants={ITEM_VARIANTS}
                      onClick={handleCopy}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed bg-white/[0.02] transition-colors cursor-pointer ${t.code}`}
                    >
                      <span className="font-mono text-base font-semibold tracking-[0.25em] text-white">
                        {promoCode}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                        {copied && <Check size={14} className={t.glow} />}
                        {!copied && <Copy size={14} />}
                        {copyLabel}
                      </span>
                    </motion.button>
                  )}

                  <motion.div
                    variants={ITEM_VARIANTS}
                    className="flex w-full flex-col gap-2"
                  >
                    <button
                      onClick={() => {
                        (handleClaim(), trackEvent("promo_cta_click"));
                      }}
                      className={`w-full px-4 py-3.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r cursor-pointer transition-all duration-200 hover:brightness-110 active:scale-[0.98] ${t.button} ${t.buttonShadow}`}
                    >
                      {chrome.i18n.getMessage("app_promo_cta")}
                    </button>

                    <button
                      onClick={() => {
                        (onClose(), trackEvent("promo_close"));
                      }}
                      className="group flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-medium text-zinc-400 cursor-pointer transition-all duration-200 hover:border-white/20 hover:bg-white/10 hover:text-white active:scale-[0.98]"
                    >
                      <X
                        size={16}
                        className="transition-transform duration-200 group-hover:rotate-90"
                      />
                      {chrome.i18n.getMessage("app_promo_dismiss")}
                    </button>
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
