// @ts-nocheck
import { ensureAlarm } from "@/util/checkAlarm";
import { MESSAGE_TYPE } from "./service/analytics/analytics";
import { addEvent } from "./service/analytics/background-analytics";
const WELCOME_URL = import.meta.env.DEV
  ? "chrome-extension://mnfekpehiijgccmpgcmecpefpofeaogj/index.html/#/welcome"
  : "chrome-extension://fagjclghcmnfinjdkdnkejodfjgkpljd/index.html#/welcome";
import { setCampaignEvent } from "./util/campaignEvent";

chrome.runtime.onMessage.addListener((message, sendResonse) => {
  if (message.type === MESSAGE_TYPE) {
    addEvent(message.name, message.timestamp_micros);
  }
});

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    const client_id = crypto.randomUUID();

    await chrome.storage.local.set({
      installed_at: Date.now(),
      client_id,
      showImportChromeBookmarks: true,
    });

    await chrome.tabs.query(
      { active: true, currentWindow: true },
      async (tabs) => {
        const url = tabs[0]?.url;
        if (!url) return;

        try {
          const searchParams = new URL(url).searchParams;
          await setCampaignEvent(searchParams);
          const partnerId = searchParams.get("aff");

          if (partnerId) {
            await chrome.storage.local.set({
              "partner-id": partnerId,
            });
          }
        } catch {
          // Invalid URL
        }
      },
    );

    chrome.tabs.create({ url: WELCOME_URL });
  } else if (details.reason === "update") {
    await setCampaignEvent();

    await chrome.storage.local.set({ showUpdateNotification: true });
    const { installed_at } = await chrome.storage.local.get("installed_at");
    if (!installed_at) {
      await chrome.storage.local.set({ installed_at: Date.now() });
    }
  }

  await chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true,
  });
  console.log("Extension installed");
});

chrome.runtime.setUninstallURL("https://forms.gle/XpMKk9XjGLPMhhri8");

function getActiveTabs(callback: (formatted: unknown) => void) {
  chrome.tabs.query({ currentWindow: true }, (tabs) => {
    const formatted = tabs.map((tab) => ({
      id: crypto.randomUUID(),
      incognito: tab.incognito || false,
      title: tab.title || "Untitled",
      url: tab.url || "",
    }));
    callback(formatted);
  });
}

function sendTabsToUI() {
  getActiveTabs((bookmarks) => {
    chrome.runtime.sendMessage({ action: "save_tabs", data: bookmarks });
  });
}

// ✅ Opens a new empty tab and closes all other tabs
function closeAllTabsButKeepOne() {
  // 1. Open a new blank tab
  chrome.tabs.create({ url: "chrome://newtab" }, (newTab) => {
    const keepId = newTab.id;

    // 2. Query all tabs in all windows
    chrome.tabs.query({ currentWindow: true }, (tabs) => {
      // 3. Collect IDs of all tabs except the newly created one
      const tabIds = tabs.map((t) => t.id).filter((id) => id && id !== keepId);

      // 4. Close all other tabs
      if (tabIds.length > 0) {
        chrome.tabs.remove(tabIds);
        console.log(`✅ Closed ${tabIds.length} tabs, kept one new tab`);
      }
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "save_all_open") {
    getActiveTabs((bookmarks) => {
      sendResponse({ data: bookmarks });
    });
    return true; // Indicates that we will send a response asynchronously
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "close_all_tabs") {
    // Get all tabs in all windows
    chrome.tabs.query({ currentWindow: true, active: true }, (tabs) => {
      const firstTabId = tabs[0]?.id;
      if (!firstTabId) return;

      // Open sidePanel on the first tab of the first window
      chrome.sidePanel.open({ tabId: firstTabId }).then(() => {
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: "check_pro" }, (response) => {
            if (response?.reply === false) return;

            // Execute actions for all tabs
            sendTabsToUI(); // make sure your function handles all windows
            closeAllTabsButKeepOne(); // also handle all windows
          });
        }, 100);
      });
    });
  }
});

function save_tab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tabId = tabs[0]?.id;
    chrome.sidePanel
      .open({ tabId })
      .then(() => {
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: "save_current_tab" });
        }, 100);
      })
      .catch((error) => {
        console.error("Failed to open side panel:", error);
      });
  });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "open_sidepanel") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      chrome.sidePanel.open({ tabId });
    });
  }
});
chrome.commands.onCommand.addListener((command) => {
  if (command === "save_tab") {
    console.log("alt+s pressed");
    save_tab();
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "save_tab") {
    save_tab();
  }
});

// import chrome bookmakrs
function collectBookmarks() {
  return new Promise((resolve) => {
    chrome.bookmarks.getTree((nodes) => {
      const list = [];

      function traverse(items) {
        for (const node of items) {
          if (node.url) {
            list.push({
              id: crypto.randomUUID(),
              incognito: false,
              title: node.title,
              url: node.url,
            });
          }
          if (node.children) traverse(node.children);
        }
      }

      traverse(nodes);
      resolve(list);
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "collect_bookmarks") {
    collectBookmarks().then((bookmarks) => {
      sendResponse({ data: bookmarks });
    });
    return true;
  }
});

void ensureAlarm();
