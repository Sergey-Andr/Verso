"use client";
import { useEffect, useState } from "react";

export const NETWORK_STATE_MESSAGE = "verso-network-state";

export type NetworkState = "online" | "offline" | "server-down";

type NetworkMessage = {
  type: typeof NETWORK_STATE_MESSAGE;
  reachable: boolean;
};

export const resolveNetworkState = ({
  hasConnection,
  serverReachable,
}: {
  hasConnection: boolean;
  serverReachable: boolean | null;
}): NetworkState => {
  if (!hasConnection) return "offline";
  if (serverReachable === false) return "server-down";
  return "online";
};

export const useNetworkState = (): NetworkState => {
  const [hasConnection, setHasConnection] = useState(true);
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);

  useEffect(() => {
    setHasConnection(navigator.onLine);

    const goOffline = () => setHasConnection(false);
    const goOnline = () => {
      setHasConnection(true);
      setServerReachable(null);
    };

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    const onMessage = (event: MessageEvent<NetworkMessage>) => {
      if (event.data?.type !== NETWORK_STATE_MESSAGE) return;
      setServerReachable(event.data.reachable);
    };

    navigator.serviceWorker?.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, []);

  return resolveNetworkState({ hasConnection, serverReachable });
};
