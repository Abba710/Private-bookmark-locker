export const MESSAGE_TYPE = "TRACK_EVENT"; // keep in sync with background-analytics.ts

export function trackEvent(name: string): void {
  try {
    chrome.runtime
      .sendMessage({
        type: MESSAGE_TYPE,
        name,
        timestamp_micros: Date.now() * 1000,
      })
      .catch((error) => {
        // background is unavailable or the extension is reloading
        console.log("track event send message error: ", error);
      });
  } catch (error) {
    // extension context invalidated, analytics must never break the app
    console.log("track event error", error);
  }
}
