import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PushSubscriptionRow } from "@/db/schema";
import { deliver, dueSubscriptions } from "@/services/push/dispatch";
import {
  pointFromPublicKey,
  readVapidKeys,
  toBase64Url,
} from "@/services/push/keys";
import { WeatherForecastData } from "@/types/forecast";

vi.mock("@/db/client", () => ({ db: null }));

const vapid = () => {
  const { publicKey, privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  return readVapidKeys({
    VAPID_PUBLIC_KEY: toBase64Url(pointFromPublicKey(publicKey)),
    VAPID_PRIVATE_KEY: privateKey.export({ format: "jwk" }).d,
    VAPID_SUBJECT: "https://esverso.com",
  })!;
};

const browserKeys = () => {
  const { publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    p256dh: toBase64Url(pointFromPublicKey(publicKey)),
    auth: toBase64Url(Buffer.alloc(16, 7)),
  };
};

const row = (patch: Partial<PushSubscriptionRow>): PushSubscriptionRow => ({
  endpoint: "https://fcm.googleapis.com/fcm/send/a",
  ...browserKeys(),
  cityLabel: "Klaipėda",
  lat: 55.7,
  lon: 21.13,
  hour: 8,
  timeZone: "Europe/Vilnius",
  lang: "en",
  lastSentAt: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  ...patch,
});

const calmDay = (date: string): WeatherForecastData[string] => ({
  date,
  temperature: Array(24).fill(5),
  feelsLike: Array(24).fill(3),
  windSpeed: Array(24).fill(10),
  windGusts: Array(24).fill(15),
  windDirection: [],
  humidity: [],
  uvIndex: [],
  cloudCover: [],
  airQuality: [],
  hourlyWeatherCode: Array(24).fill(3),
  utcOffsetSeconds: 7200,
  weatherCode: 3,
  precipitation: 0,
  precipitationSum: 0,
  precipitationHours: 0,
  maxTemperature: 5,
  minTemperature: 5,
});

const FORECAST: WeatherForecastData = {
  "2026-11-29": calmDay("2026-11-29"),
  "2026-11-30": calmDay("2026-11-30"),
};

const NOW = new Date("2026-11-29T06:00:20Z");

afterEach(() => vi.unstubAllGlobals());

describe("hourly dispatch", () => {
  it("picks only subscriptions whose hour has come in their own zone", () => {
    const rows = [
      row({ endpoint: "https://a.example/1", hour: 8 }),
      row({ endpoint: "https://a.example/2", hour: 9 }),
      row({
        endpoint: "https://a.example/3",
        hour: 3,
        timeZone: "America/New_York",
      }),
    ];
    expect(dueSubscriptions(rows, NOW).map((r) => r.endpoint)).toEqual([
      "https://a.example/1",
    ]);
  });

  it("asks for one forecast per place and reports gone subscriptions", async () => {
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      const headers = init.headers as Record<string, string>;
      expect(headers["Content-Encoding"]).toBe("aes128gcm");
      expect(headers.TTL).toBe("3600");
      expect(headers.Authorization).toMatch(/^vapid t=.+, k=.+$/);
      return new Response(null, { status: url.endsWith("/gone") ? 410 : 201 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const loadForecast = vi.fn(async () => FORECAST);

    const deliveries = await deliver(
      [
        row({ endpoint: "https://fcm.googleapis.com/fcm/send/ok" }),
        row({ endpoint: "https://web.push.apple.com/gone" }),
      ],
      vapid(),
      NOW,
      loadForecast,
    );

    expect(loadForecast).toHaveBeenCalledTimes(1);
    expect(deliveries.map((d) => d.outcome)).toEqual(["sent", "gone"]);
  });

  it("sends nothing when the forecast could not be loaded", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const deliveries = await deliver([row({})], vapid(), NOW, async () => {
      throw new Error("down");
    });
    expect(deliveries[0].outcome).toBe("no-forecast");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
