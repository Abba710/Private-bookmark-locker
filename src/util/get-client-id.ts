let clientIdPromise: Promise<string> | null = null;

export function getClientId(): Promise<string> {
  if (!clientIdPromise) {
    clientIdPromise = (async () => {
      const { client_id } = await chrome.storage.local.get("client_id");

      if (typeof client_id === "string" && client_id.length > 0) {
        return client_id;
      }

      const newId = crypto.randomUUID();

      await chrome.storage.local.set({ client_id: newId });

      return newId;
    })();
  }

  return clientIdPromise;
}
