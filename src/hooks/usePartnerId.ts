import { useEffect, useState } from "react";

export default function usePartnerId() {
  const [partnerId, setPartnerId] = useState("");

  useEffect(() => {
    chrome.storage.local.get("partner-id", (result) => {
      const data = result as { "partner-id"?: string };

      if (data["partner-id"]) {
        setPartnerId(data["partner-id"]);
      }
    });
  }, []);

  // Возвращаем значение, чтобы компонент мог его использовать
  return partnerId;
}
