import { describe, expect, it } from "vitest";
import { parseSubscriptionInput } from "@/services/push/subscriptions";

const body = (lat: unknown, lon: unknown) => ({
  subscription: {
    endpoint: "https://push.example.com/abc",
    keys: { p256dh: "BPub_key-1", auth: "auth_1" },
  },
  cityLabel: "Клайпеда",
  lat,
  lon,
  hour: 8,
  timeZone: "Europe/Vilnius",
  lang: "uk",
});

describe("parseSubscriptionInput", () => {
  it("точку GPS в базу не пускает: огрубляет до двух знаков", () => {
    const input = parseSubscriptionInput(body(55.7176832, 21.1349215));
    expect(input).toMatchObject({ lat: 55.72, lon: 21.13 });
  });

  it("точку города из поиска сохраняет как есть", () => {
    const input = parseSubscriptionInput(body(50.45466, 30.5238));
    expect(input).toMatchObject({ lat: 50.45466, lon: 30.5238 });
  });
});
