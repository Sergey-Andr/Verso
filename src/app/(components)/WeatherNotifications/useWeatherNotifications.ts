"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MY_CITIES } from "@/constants";
import { Language } from "@/constants/i18n";
import { getStoredData, setStoredData } from "@/utils/store";
import { shouldSkipWorker } from "@/providers/PWAInstallProvider";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { readStoredCities } from "@/app/(components)/MyCities/utils/roles";
import { sameCity } from "@/app/(components)/MyCities/utils/sameCity";
import { readLatestCity } from "@/app/(components)/MyCities/useMyCities";

export const NOTIFICATION_CHOICE = "weather-notifications" as const;
export const DEFAULT_NOTIFICATION_HOUR = 8;

export type NotificationStatus =
  | "loading"
  | "unsupported"
  | "ios-install"
  | "worker-off"
  | "server-off"
  | "denied"
  | "off"
  | "on";

type Choice = { city: StoredCity; hour: number };

const keyBytes = (base64url: string): Uint8Array<ArrayBuffer> => {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const readChoice = (): Choice | null => {
  const raw = getStoredData(NOTIFICATION_CHOICE);
  const [city] = readStoredCities(raw?.city ? [raw.city] : []);
  const hour = Number(raw?.hour);
  if (!city || !Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  return { city, hour };
};

const isIOSBrowserTab = () => {
  const ua = navigator.userAgent || "";
  const ios =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;
  return ios && !standalone;
};

const pushSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

const saveOnServer = (
  subscription: PushSubscription,
  choice: Choice,
  lang: Language,
) =>
  fetch("/api/push/subscription", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      cityLabel: choice.city.cityLabel,
      lat: choice.city.lat,
      lon: choice.city.lon,
      hour: choice.hour,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      lang,
    }),
  }).then((response) => {
    if (!response.ok) throw new Error(`save failed: ${response.status}`);
  });

export const useWeatherNotifications = (lang: Language) => {
  const [status, setStatus] = useState<NotificationStatus>("loading");
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [cities, setCities] = useState<StoredCity[]>([]);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const saved = readStoredCities(getStoredData(MY_CITIES));
    const latest = readLatestCity();
    const stored = readChoice();
    const list = [stored?.city, latest, ...saved].reduce<StoredCity[]>(
      (acc, city) =>
        city?.cityLabel && !acc.some((known) => sameCity(known, city))
          ? [...acc, city]
          : acc,
      [],
    );
    setCities(list);
    setChoice(
      stored ??
        (list[0] ? { city: list[0], hour: DEFAULT_NOTIFICATION_HOUR } : null),
    );

    let cancelled = false;
    (async () => {
      if (!pushSupported()) {
        setStatus(isIOSBrowserTab() ? "ios-install" : "unsupported");
        return;
      }
      if (shouldSkipWorker()) {
        setStatus("worker-off");
        return;
      }
      try {
        const response = await fetch("/api/push/key", { cache: "no-store" });
        const body = response.ok ? await response.json() : null;
        if (cancelled) return;
        if (!body?.publicKey) {
          setStatus("server-off");
          return;
        }
        setPublicKey(body.publicKey);
        const reg = await navigator.serviceWorker.ready;
        if (cancelled) return;
        setRegistration(reg);
        if (Notification.permission === "denied") {
          setStatus("denied");
          return;
        }
        const existing = await reg.pushManager.getSubscription();
        if (!cancelled) setStatus(existing && stored ? "on" : "off");
      } catch {
        if (!cancelled) setStatus("server-off");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    setSent(false);
    try {
      await action();
    } catch (error) {
      console.error("notifications:", error);
      if ("Notification" in window && Notification.permission === "denied") {
        setStatus("denied");
      } else {
        setFailed(true);
      }
    } finally {
      setBusy(false);
    }
  }, []);

  const enable = useCallback(() => {
    if (!registration || !publicKey || !choice) return;
    const subscribing = registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    });
    return run(async () => {
      const subscription = await subscribing;
      try {
        await saveOnServer(subscription, choice, lang);
      } catch (error) {
        await subscription.unsubscribe().catch(() => undefined);
        throw error;
      }
      setStoredData(NOTIFICATION_CHOICE, choice);
      setStatus("on");
    });
  }, [registration, publicKey, choice, lang, run]);

  const disable = useCallback(() => {
    if (!registration) return;
    return run(async () => {
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setStatus("off");
    });
  }, [registration, run]);

  const update = useCallback(
    (next: Choice) => {
      setChoice(next);
      if (status !== "on" || !registration) return;
      return run(async () => {
        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          setStatus("off");
          return;
        }
        await saveOnServer(subscription, next, lang);
        setStoredData(NOTIFICATION_CHOICE, next);
      });
    },
    [status, registration, lang, run],
  );

  const sendNow = useCallback(() => {
    if (!registration) return;
    return run(async () => {
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setStatus("off");
        return;
      }
      const response = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      if (response.status === 404 || response.status === 410) {
        await subscription.unsubscribe().catch(() => undefined);
        setStatus("off");
      }
      if (!response.ok) throw new Error(`send failed: ${response.status}`);
      setSent(true);
    });
  }, [registration, run]);

  const selectCity = useCallback(
    (index: number) => {
      const city = cities[index];
      if (city)
        update({ city, hour: choice?.hour ?? DEFAULT_NOTIFICATION_HOUR });
    },
    [cities, choice, update],
  );

  const selectHour = useCallback(
    (hour: number) => {
      if (choice) update({ ...choice, hour });
    },
    [choice, update],
  );

  const cityIndex = useMemo(
    () =>
      choice ? cities.findIndex((city) => sameCity(city, choice.city)) : -1,
    [cities, choice],
  );

  return {
    status,
    cities,
    cityIndex,
    hour: choice?.hour ?? DEFAULT_NOTIFICATION_HOUR,
    busy,
    failed,
    sent,
    enable,
    disable,
    sendNow,
    selectCity,
    selectHour,
  };
};
