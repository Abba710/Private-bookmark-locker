import { AlertCircle, RefreshCw } from "lucide-react";

type Props = {
  onClick: () => void;
};

/**
 * SyncUpsell Component
 * Placeholder for non-PRO users. Mirrors the real SyncStatus layout:
 * warning badge on the left, refresh button on the right.
 * Any click opens the paywall.
 */
export function SyncUpsell({ onClick }: Props) {
  return (
    <div className="ds-sync">
      <button
        onClick={onClick}
        title={chrome.i18n.getMessage("app_sync_upsell_title")}
        className="ds-sync-badge ds-sync-badge--upsell"
      >
        <AlertCircle />
      </button>

      <button
        onClick={onClick}
        title={chrome.i18n.getMessage("app_sync_upsell_force_title")}
        className="btn-icon btn-icon--outline ds-sync-refresh"
      >
        <RefreshCw />
      </button>
    </div>
  );
}
