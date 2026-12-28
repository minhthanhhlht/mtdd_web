import * as React from "react";
import { SystemBanner } from "./Alert";

export function useOnlineStatus(): boolean {
  const [online, setOnline] = React.useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  React.useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return online;
}

/**
 * Automatic offline indicator banner on --z-banner layer.
 * Optional onReconnect callback can trigger a Toast notification.
 */
export function NetworkBanner({
  offlineText = "Mất kết nối mạng — thay đổi sẽ được đồng bộ khi có mạng trở lại.",
  onReconnect,
}: {
  offlineText?: string;
  onReconnect?: () => void;
}) {
  const online = useOnlineStatus();
  const wasOffline = React.useRef(false);

  React.useEffect(() => {
    if (!online) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      onReconnect?.();
    }
  }, [online, onReconnect]);

  return (
    <SystemBanner open={!online} tone="warning">
      {offlineText}
    </SystemBanner>
  );
}
