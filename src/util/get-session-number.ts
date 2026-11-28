export async function getSessionInfo() {
  const { session_id, session_number } = await chrome.storage.local.get([
    "session_id",
    "session_number",
  ]);

  return { session_id, session_number };
}
