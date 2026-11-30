import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";

const SOURCE = readFileSync(
  path.resolve(import.meta.dirname, "..", "public", "sw.js"),
  "utf8",
);

type Listener = (event: any) => void;

const loadWorker = (windows: any[] = []) => {
  const listeners = new Map<string, Listener>();
  const showNotification = vi.fn(async () => undefined);
  const openWindow = vi.fn(async () => null);
  const self = {
    addEventListener: (type: string, listener: Listener) =>
      listeners.set(type, listener),
    location: { origin: "https://esverso.com" },
    registration: { showNotification, pushManager: {} },
    clients: {
      matchAll: async () => windows,
      openWindow,
      claim: async () => {},
    },
    skipWaiting: async () => {},
  };
  vm.runInNewContext(SOURCE, {
    self,
    caches: {},
    fetch,
    URL,
    Request,
    Response,
  });

  const fire = async (type: string, event: any) => {
    let pending: Promise<unknown> = Promise.resolve();
    listeners.get(type)!({
      ...event,
      waitUntil: (p: Promise<unknown>) => (pending = p),
    });
    await pending;
  };
  return { fire, showNotification, openWindow };
};

const pushEvent = (payload: unknown) => ({
  data:
    payload === undefined
      ? null
      : {
          json: () => {
            if (typeof payload === "string") throw new SyntaxError("bad");
            return payload;
          },
        },
});

describe("service worker notifications", () => {
  it("shows the text that came inside the push", async () => {
    const worker = loadWorker();
    await worker.fire(
      "push",
      pushEvent({
        title: "Клайпеда — найближчі години",
        body: "Вітряно",
        url: "/uk/погода/Клайпеда/55.7/21.13",
        tag: "verso-weather",
      }),
    );
    expect(worker.showNotification).toHaveBeenCalledWith(
      "Клайпеда — найближчі години",
      expect.objectContaining({
        body: "Вітряно",
        tag: "verso-weather",
        data: { url: "/uk/погода/Клайпеда/55.7/21.13" },
      }),
    );
  });

  it("still shows a notification when the push is empty or unreadable", async () => {
    for (const payload of [undefined, "not json"]) {
      const worker = loadWorker();
      await worker.fire("push", pushEvent(payload));
      expect(worker.showNotification).toHaveBeenCalledWith(
        "Verso",
        expect.objectContaining({ data: { url: "/" } }),
      );
    }
  });

  it("focuses the open window of the same city instead of opening another", async () => {
    const focus = vi.fn(async () => undefined);
    const worker = loadWorker([
      { url: "https://esverso.com/uk/city", focus, navigate: vi.fn() },
    ]);
    const close = vi.fn();
    await worker.fire("notificationclick", {
      notification: { close, data: { url: "/uk/city" } },
    });
    expect(close).toHaveBeenCalled();
    expect(focus).toHaveBeenCalled();
    expect(worker.openWindow).not.toHaveBeenCalled();
  });

  it("opens the city page when no window of the site is open", async () => {
    const worker = loadWorker();
    await worker.fire("notificationclick", {
      notification: { close: () => {}, data: { url: "/uk/city" } },
    });
    expect(worker.openWindow).toHaveBeenCalledWith(
      "https://esverso.com/uk/city",
    );
  });
});
