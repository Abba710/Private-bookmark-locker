import type { JSX } from "preact/jsx-runtime";

export type Bookmark = {
  id: string;
  url?: string;
  title?: string;
  incognito?: boolean;
  isFolder?: boolean;
  children?: Bookmark[];
  dateAdded?: number;
  updatedAt?: number;
};

export interface BookmarkStore {
  bookmarks: Bookmark[];
  setBookmarks: (bookmarks: Bookmark[]) => void;
}

export interface SwitchStore {
  Switch: boolean;
  setSwitch: (filtered: boolean) => void;
}

export type DraggableItemProps = {
  id: string;
  children: (props: {
    listeners: Record<string, any>;
    attributes: Record<string, any>;
    setDroppableRef?: (node: HTMLElement | null) => void;
  }) => JSX.Element;
};

export interface LockOverlayStore {
  isLocked: boolean;
  mode: "unlock" | "setup" | "nolock";
  setIsLocked: (locked: boolean) => void;
  setMode: (mode: "unlock" | "setup" | "nolock") => void;
}

export interface FeedbackStore {
  showFeedback: boolean;
  setShowFeedback: (show: boolean) => void;
}

export type StorageSchema = {
  bookmarks: Bookmark[];
};

export type StorageChanges<T> = {
  [K in keyof T]?: {
    oldValue?: T[K];
    newValue?: T[K];
  };
};

export type supportDialogProps = {
  supportOpen: boolean;
  setSupportOpen: (open: boolean) => void;
};

export type promoteProps = {
  promoteOpen: boolean;
  setPromoteOpen: (open: boolean) => void;
};

export type notificationDialogProps = {
  notificationOpen: boolean;
  setNotificationOpen: (open: boolean) => void;
};

export interface User {
  id: string;
  mail: string | undefined;
}

export interface SubscribeState {
  isPro: boolean;
  isLoading: boolean;
  // Method to check subscription status
  checkSubscription: () => Promise<void>;
  // Method for manual status setting (optional, for optimistic UI updates)
  setPlan: (status: boolean) => void;
}

export interface usePremiumModalStoreProps {
  premiumModalOpen: boolean;
  setPremiumModalOpen: (open: boolean) => void;
}

export interface useSubscribePlanStoreProps {
  isPro: boolean;
  setPlan: (p: boolean) => void;
}

export interface useFloatWidgetStoreProps {
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
}

export interface useUserStoreProps {
  user: User | null;
  setUser: (user: User | null) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

// analytics

interface BaseEvents {
  name: string;
}

export interface StandartEvent extends BaseEvents {
  name: string;
  params: {
    session_id: number;
    c_session_number: number;
    engagement_time_msec: number;
    app_version: string;
    days_since_install: number;
  };
  timestamp_micros: number;
}

interface campaignDetailsEvent extends BaseEvents {
  name: "campaign_details";
  params: {
    source: string;
    medium: string;
    campaign?: string;
  };
}

export type EventTypes = StandartEvent | campaignDetailsEvent;

export interface payloadTypes {
  events: EventTypes[];
  client_id: string;
  user_properties: {
    loggedin: { value: string };
    user_type: { value: string };
  };
}

export interface useAnalyticsEventsStoreProps {
  events: EventTypes[];
  setEvents: (event: EventTypes) => void;
  clearEvents: (count: number) => void;
}

export type promoEventTypes = {
  event_id: string;
  event_name: string;
  promocode: string;
  discount: number;
  expires_at: Date;
};

export interface usePromotionEventsStoreProps {
  promoEvent: promoEventTypes | null;
  setPromoEvent: (promoEvent: promoEventTypes) => void;
}
