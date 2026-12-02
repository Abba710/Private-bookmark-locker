export async function setSessionInfo() {
  const session_id = Date.now() + Math.random();

  const { session_number = 0 } =
    await chrome.storage.local.get("session_number");

  await chrome.storage.local.set({
    session_id,
    session_number: (session_number as number) + 1,
  });
}
