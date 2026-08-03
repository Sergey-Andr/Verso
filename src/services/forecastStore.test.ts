import { describe, expect, it, vi } from "vitest";

vi.mock("@/db/client", () => ({ db: null }));

import {
  dropStaleForecasts,
  readSharedForecast,
  writeSharedForecast,
} from "@/services/forecastStore";

describe("shared forecast store without a database", () => {
  it("reads nothing", async () => {
    expect(await readSharedForecast("50.45,30.52")).toBeNull();
  });

  it("writing is a no-op instead of a crash", async () => {
    await expect(
      writeSharedForecast("50.45,30.52", { "2026-08-02": {} } as never),
    ).resolves.toBeUndefined();
  });

  it("cleanup removes nothing", async () => {
    expect(await dropStaleForecasts(new Date())).toBe(0);
  });
});
