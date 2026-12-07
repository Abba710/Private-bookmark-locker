import { useLockOverlayStore } from "@/storage/statelibrary";

const SESSION_UNLOCKED_KEY = "SESSION_UNLOCKED_KEY";
const DONT_NEED_PASS_KEY = "dontNeedPass";

// Direct access to store setters outside of components
const setLockOverlay = (value: boolean) =>
  useLockOverlayStore.getState().setIsLocked(value);

const setMode = (mode: "unlock" | "setup" | "nolock") =>
  useLockOverlayStore.getState().setMode(mode);

// Generate a random salt
function generateSalt(length = 16) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array));
}

// Hash password + salt with SHA-256
async function hashPassword(password: string, salt: string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + salt);
  const buffer = await crypto.subtle.digest("SHA-256", data);
  const byteArray = Array.from(new Uint8Array(buffer));
  return btoa(String.fromCharCode(...byteArray));
}

// Save a new password to chrome.storage.local
export async function savePassword(password: string) {
  return new Promise<void>(async (resolve) => {
    const salt = generateSalt();
    const hash = await hashPassword(password, salt);
    chrome.storage.local.set({ salt, hash }, async () => {
      await setSessionStatus(true); // mark session as unlocked
      setLockOverlay(false); // hide overlay
      resolve();
    });
  });
}

// Validate or set password depending on the current mode
export async function handleSubmitPassword(password: string) {
  return new Promise<void>((resolve, reject) => {
    chrome.storage.local.get(["salt", "hash"], async (result) => {
      const { salt, hash } = result;

      // If password is not set, create a new one
      if (!salt || !hash) {
        try {
          await savePassword(password);
          resolve();
        } catch {
          reject("Failed to save password");
        }
        return;
      }

      // Compare entered password with stored hash
      try {
        const inputHash = await hashPassword(password, String(salt));
        if (inputHash === hash) {
          await setSessionStatus(true); // mark session as unlocked
          setLockOverlay(false); // hide overlay
          resolve();
        } else {
          reject(chrome.i18n.getMessage("app_password_incorrect_error")); // incorrect password
        }
      } catch {
        reject(chrome.i18n.getMessage("app_password_hashing_error")); // hashing failed
      }
    });
  });
}

// Check if password exists in storage (used to decide lock mode)
export async function getLockStatus() {
  const stored = await chrome.storage.local.get([
    "salt",
    "hash",
    DONT_NEED_PASS_KEY,
  ]);

  if (stored[DONT_NEED_PASS_KEY] === true) {
    setMode("nolock");
    return;
  }

  setMode(stored.salt && stored.hash ? "unlock" : "setup");
}

// Read session key from chrome.storage.session
export async function getSessionKey(): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.storage.session.get([SESSION_UNLOCKED_KEY], (result) => {
      resolve(result[SESSION_UNLOCKED_KEY] === true);
    });
  });
}

// Write session key to chrome.storage.session
export async function setSessionStatus(status: boolean) {
  await chrome.storage.session.set({ [SESSION_UNLOCKED_KEY]: status });
}

// Determine if the overlay should be shown at app startup
export async function getInitialLockState(): Promise<boolean> {
  const stored = await chrome.storage.local.get([
    "salt",
    "hash",
    DONT_NEED_PASS_KEY,
  ]);

  if (stored[DONT_NEED_PASS_KEY] === true) {
    setMode("nolock");
    return false;
  }

  const unlocked = await getSessionKey();
  if (unlocked) return false;

  const passwordSet = Boolean(stored.salt && stored.hash);
  setMode(passwordSet ? "unlock" : "setup");
  return true;
}

export async function dontNeedLock() {
  useLockOverlayStore.getState().setMode("nolock");
  useLockOverlayStore.getState().setIsLocked(false);
  await chrome.storage.local.set({ [DONT_NEED_PASS_KEY]: true });
}

export async function lockSession() {
  const stored = await chrome.storage.local.get([DONT_NEED_PASS_KEY]);
  await setSessionStatus(false);
  if (stored[DONT_NEED_PASS_KEY]) {
    await chrome.storage.local.remove(DONT_NEED_PASS_KEY);
    setMode("setup");
    setLockOverlay(true);
  }
  setMode("unlock");
  setLockOverlay(true);
  return;
}
