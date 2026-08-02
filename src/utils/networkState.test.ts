import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  NETWORK_STATE_MESSAGE,
  resolveNetworkState,
} from "@/utils/networkState";

describe("resolveNetworkState", () => {
  it("отказ сервера при живом подключении — не «нет интернета»", () => {
    expect(
      resolveNetworkState({ hasConnection: true, serverReachable: false }),
    ).toBe("server-down");
  });

  it("без подключения это офлайн, что бы ни сообщил воркер", () => {
    expect(
      resolveNetworkState({ hasConnection: false, serverReachable: true }),
    ).toBe("offline");
    expect(
      resolveNetworkState({ hasConnection: false, serverReachable: false }),
    ).toBe("offline");
    expect(
      resolveNetworkState({ hasConnection: false, serverReachable: null }),
    ).toBe("offline");
  });

  it("пока воркер молчит, верим браузеру", () => {
    expect(
      resolveNetworkState({ hasConnection: true, serverReachable: null }),
    ).toBe("online");
  });

  it("удавшийся запрос через воркер возвращает в онлайн", () => {
    expect(
      resolveNetworkState({ hasConnection: true, serverReachable: true }),
    ).toBe("online");
  });
});

describe("имя сообщения о состоянии сети", () => {
  it("совпадает с тем, что рассылает sw.js", () => {
    const source = readFileSync(
      path.resolve(import.meta.dirname, "..", "..", "public", "sw.js"),
      "utf-8",
    );

    expect(source).toContain(`const NETWORK_STATE = "${NETWORK_STATE_MESSAGE}"`);
  });
});
