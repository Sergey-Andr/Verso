import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db/client", () => ({ db: null }));

import {
  blockProvider,
  isProviderBlocked,
  resetProviderCooldown,
} from "@/services/providerCooldown";

describe("provider cooldown without a database", () => {
  it("asks the database at most once per process", async () => {
    await isProviderBlocked();
    await isProviderBlocked();
    expect(await isProviderBlocked()).toBe(false);
  });

  beforeEach(() => {
    vi.useFakeTimers();
    resetProviderCooldown();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is not blocked before anything happens", async () => {
    expect(await isProviderBlocked()).toBe(false);
  });

  it("blocks for the default window when retry-after is missing", async () => {
    await blockProvider(null);
    expect(await isProviderBlocked()).toBe(true);

    vi.advanceTimersByTime(15 * 60 * 1000 - 1);
    expect(await isProviderBlocked()).toBe(true);

    vi.advanceTimersByTime(2);
    expect(await isProviderBlocked()).toBe(false);
  });

  it("honours retry-after in seconds", async () => {
    await blockProvider("30");
    vi.advanceTimersByTime(29_000);
    expect(await isProviderBlocked()).toBe(true);

    vi.advanceTimersByTime(2_000);
    expect(await isProviderBlocked()).toBe(false);
  });

  it("caps retry-after at one hour", async () => {
    await blockProvider("86400");
    vi.advanceTimersByTime(60 * 60 * 1000 + 1);
    expect(await isProviderBlocked()).toBe(false);
  });

  it("never shortens an existing cooldown", async () => {
    await blockProvider("3600");
    await blockProvider("1");
    vi.advanceTimersByTime(60_000);
    expect(await isProviderBlocked()).toBe(true);
  });
});
