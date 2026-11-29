"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type BIP = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type Ctx = {
  canInstall: boolean;
  install: () => Promise<void> | void;
  isInstalled: boolean;
  isIOS: boolean;
};

import { SW_ON_LOCALHOST } from "@/constants";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "::1"];

const isLocalHost = () =>
  typeof window !== "undefined" &&
  LOCAL_HOSTS.includes(window.location.hostname);

const isWorkerForcedOnLocalHost = () => {
  try {
    return window.localStorage.getItem(SW_ON_LOCALHOST) === "1";
  } catch {
    return false;
  }
};

export const shouldSkipWorker = () => isLocalHost() && !isWorkerForcedOnLocalHost();

const C = createContext<Ctx>({
  canInstall: false,
  install: () => {},
  isInstalled: false,
  isIOS: false,
});

export function PWAInstallProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const deferred = useRef<BIP | null>(null);
  const registeredOnce = useRef(false);

  useEffect(() => {
    if (registeredOnce.current) return;
    registeredOnce.current = true;

    const onBIP = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BIP;
      setCanInstall(true);
    };
    const onInstalled = () => {
      deferred.current = null;
      setCanInstall(false);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", onBIP as any);
    window.addEventListener("appinstalled", onInstalled);

    const ua = navigator.userAgent || navigator.vendor;
    const isiOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === "MacIntel" &&
        (navigator as any).maxTouchPoints > 1);
    setIsIOS(isiOS);

    const checkStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    setIsInstalled(checkStandalone);

    (async () => {
      if (!("serviceWorker" in navigator)) return;
      try {
        if (shouldSkipWorker()) {
          const registrations =
            await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((r) => r.unregister()));
          if ("caches" in window) {
            const names = await caches.keys();
            await Promise.all(
              names
                .filter((name) => name.startsWith("verso-"))
                .map((name) => caches.delete(name)),
            );
          }
          return;
        }

        const existing = await navigator.serviceWorker.getRegistration("/");
        if (existing) await existing.update();
        else await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
      } catch (e) {
        console.error("SW register failed", e);
      }
    })();

    return () => {
      window.removeEventListener("beforeinstallprompt", onBIP as any);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferred.current) return;
    setCanInstall(false);
    await deferred.current.prompt();
    const { outcome } = await deferred.current.userChoice;

    deferred.current = null;
    if (outcome !== "accepted") {
      setTimeout(() => setCanInstall(true), 10_000);
    }
  };

  return (
    <C.Provider value={{ canInstall, install, isInstalled, isIOS }}>
      {children}
    </C.Provider>
  );
}

export const usePWAInstall = () => useContext(C);
