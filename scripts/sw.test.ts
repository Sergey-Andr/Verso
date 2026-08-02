import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

type Message = { type: string; reachable: boolean; at: number };

const SW_SOURCE = readFileSync(
  path.resolve(import.meta.dirname, "..", "public", "sw.js"),
  "utf-8",
);

const makeCache = () => {
  const store = new Map<string, Response>();
  return {
    store,
    async put(request: Request, response: Response) {
      store.set(request.url, response);
    },
    async keys() {
      return [...store.keys()].map((url) => ({ url }) as Request);
    },
    async delete(request: Request) {
      return store.delete(request.url);
    },
    async add() {},
    async match(request: Request) {
      return store.get(request.url);
    },
  };
};

const bootstrap = ({
  fetchImpl,
  cached,
}: {
  fetchImpl: (request: Request) => Promise<Response>;
  cached?: Record<string, string>;
}) => {
  const messages: Message[] = [];
  const cache = makeCache();
  for (const [url, body] of Object.entries(cached ?? {})) {
    cache.store.set(url, new Response(body));
  }

  const listeners = new Map<string, (event: any) => void>();

  const context: Record<string, unknown> = {
    self: {
      addEventListener: (type: string, cb: (event: any) => void) =>
        listeners.set(type, cb),
      skipWaiting: async () => {},
      clients: {
        claim: async () => {},
        matchAll: async () => [
          { postMessage: (message: Message) => messages.push(message) },
        ],
      },
      location: { hostname: "esverso.com" },
    },
    caches: {
      open: async () => cache,
      keys: async () => [],
      delete: async () => true,
      match: async (request: Request) => cache.match(request),
    },
    fetch: (request: Request) => fetchImpl(request),
    Request,
    Response,
    URL,
    console,
  };
  context.globalThis = context;

  vm.createContext(context);
  vm.runInContext(SW_SOURCE, context);

  const navigate = async (url: string) => {
    const handler = listeners.get("fetch");
    if (!handler) throw new Error("sw.js не подписался на fetch");

    let answer: Promise<Response> | undefined;
    handler({
      request: { url, method: "GET", mode: "navigate" } as unknown as Request,
      respondWith: (value: Promise<Response>) => {
        answer = value;
      },
    });
    return answer ? await answer : undefined;
  };

  return { navigate, messages };
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("sw.js: сообщение о состоянии сети", () => {
  it("при отказе сети сообщает клиенту, что сервер недостижим", async () => {
    const { navigate, messages } = bootstrap({
      fetchImpl: async () => {
        throw new Error("offline");
      },
      cached: { "https://esverso.com/uk": "<html>кеш</html>" },
    });

    await navigate("https://esverso.com/uk");

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      type: "verso-network-state",
      reachable: false,
    });
  });

  it("повторный отказ второго сообщения не шлёт", async () => {
    const { navigate, messages } = bootstrap({
      fetchImpl: async () => {
        throw new Error("offline");
      },
      cached: { "https://esverso.com/uk": "<html>кеш</html>" },
    });

    await navigate("https://esverso.com/uk");
    await navigate("https://esverso.com/uk");

    expect(messages).toHaveLength(1);
  });

  it("вернувшаяся сеть сообщается один раз", async () => {
    let online = false;
    const { navigate, messages } = bootstrap({
      fetchImpl: async () => {
        if (!online) throw new Error("offline");
        return new Response("<html>свежее</html>", { status: 200 });
      },
      cached: { "https://esverso.com/uk": "<html>кеш</html>" },
    });

    await navigate("https://esverso.com/uk");
    online = true;
    await navigate("https://esverso.com/uk");
    await navigate("https://esverso.com/uk");

    expect(messages.map((m) => m.reachable)).toEqual([false, true]);
  });

  it("ответ 5xx считается отказом наравне с обрывом", async () => {
    const { navigate, messages } = bootstrap({
      fetchImpl: async () => new Response("boom", { status: 503 }),
      cached: { "https://esverso.com/uk": "<html>кеш</html>" },
    });

    await navigate("https://esverso.com/uk");

    expect(messages[0]).toMatchObject({ reachable: false });
  });

  it("удачная навигация в онлайне сообщает о доступности сервера", async () => {
    const { navigate, messages } = bootstrap({
      fetchImpl: async () => new Response("<html>свежее</html>", { status: 200 }),
    });

    await navigate("https://esverso.com/uk");

    expect(messages[0]).toMatchObject({ reachable: true });
  });
});
