import { describe, expect, it } from "vitest";
import { isDue, localSlot } from "@/services/push/due";

const at = (iso: string) => new Date(iso);

describe("which subscriptions are due", () => {
  it("is due during the chosen hour of the subscriber's own time zone", () => {
    const schedule = { hour: 8, timeZone: "Europe/Vilnius", lastSentAt: null };
    expect(isDue(schedule, at("2026-11-29T06:00:30Z"))).toBe(true);
    expect(isDue(schedule, at("2026-11-29T06:59:59Z"))).toBe(true);
    expect(isDue(schedule, at("2026-11-29T05:59:59Z"))).toBe(false);
    expect(isDue(schedule, at("2026-11-29T07:00:00Z"))).toBe(false);
  });

  it("does not send twice in the same hour when the scheduler retries", () => {
    const schedule = {
      hour: 8,
      timeZone: "Europe/Vilnius",
      lastSentAt: at("2026-11-29T06:00:05Z"),
    };
    expect(isDue(schedule, at("2026-11-29T06:20:00Z"))).toBe(false);
    expect(isDue(schedule, at("2026-11-30T06:00:10Z"))).toBe(true);
  });

  it("follows daylight saving time instead of a fixed UTC offset", () => {
    const schedule = { hour: 8, timeZone: "Europe/Kyiv", lastSentAt: null };
    expect(isDue(schedule, at("2026-07-01T05:00:00Z"))).toBe(true);
    expect(isDue(schedule, at("2026-12-01T06:00:00Z"))).toBe(true);
    expect(isDue(schedule, at("2026-12-01T05:00:00Z"))).toBe(false);
  });

  it("treats midnight as hour zero, not 24", () => {
    expect(localSlot(at("2026-11-29T22:00:00Z"), "Europe/Vilnius")).toEqual({
      key: "2026-11-30 00",
      hour: 0,
    });
    const schedule = { hour: 0, timeZone: "Europe/Vilnius", lastSentAt: null };
    expect(isDue(schedule, at("2026-11-29T22:10:00Z"))).toBe(true);
  });

  it("skips a subscription with an unknown time zone instead of throwing", () => {
    const schedule = { hour: 8, timeZone: "Mars/Olympus", lastSentAt: null };
    expect(isDue(schedule, at("2026-11-29T08:00:00Z"))).toBe(false);
  });
});
