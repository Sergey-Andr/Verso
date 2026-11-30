import { describe, expect, it } from "vitest";
import {
  clearVisitorData,
  cookieNames,
  expiredCookie,
} from "@/app/policy/clearVisitorData";

const memoryStorage = (entries: Record<string, string>) => {
  const data = new Map(Object.entries(entries));
  return { data, clear: () => data.clear() };
};

const cookieJar = (header: string) => {
  const live = new Map(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [name, ...value] = part.split("=");
        return [name, value.join("=")] as const;
      }),
  );
  return {
    live,
    read: () =>
      Array.from(live, ([name, value]) => `${name}=${value}`).join("; "),
    write: (cookie: string) => {
      const [pair, ...attributes] = cookie.split(";").map((p) => p.trim());
      const [name, value] = pair.split("=");
      const expired = attributes.some(
        (a) => a === "max-age=0" || a.startsWith("expires=Thu, 01 Jan 1970"),
      );
      const rootPath = attributes.includes("path=/");
      if (expired && rootPath) live.delete(name);
      else live.set(name, value);
    },
  };
};

const cacheStore = (names: string[]) => {
  const live = new Set(names);
  return {
    live,
    keys: async () => Array.from(live),
    delete: async (name: string) => live.delete(name),
  };
};

describe("clearVisitorData", () => {
  it("удаляет всё, что проект кладёт на устройство", async () => {
    const local = memoryStorage({
      "my-cities": "[]",
      timestamp: "24",
      i18nextLng: "ru",
      "ai_tr_v2:ru": "{}",
    });
    const session = memoryStorage({ any: "1" });
    const cookies = cookieJar(
      `i18nextLng=ru; device-type=mobile; first-enter=${encodeURIComponent(
        JSON.stringify({ lat: 55.7, lon: 21.1 }),
      )}; latest-city=x; prev-path=%2Fru; isRejected=true`,
    );
    const caches = cacheStore(["verso-pages-v2", "verso-data-v2"]);

    const report = await clearVisitorData({ local, session, cookies, caches });

    expect(local.data.size).toBe(0);
    expect(session.data.size).toBe(0);
    expect(cookies.live.size).toBe(0);
    expect(caches.live.size).toBe(0);
    expect(report.failed).toEqual([]);
    expect(report.cookies).toContain("first-enter");
    expect(report.caches).toEqual(["verso-pages-v2", "verso-data-v2"]);
  });

  it("недоступное хранилище не мешает удалить остальное и попадает в отчёт", async () => {
    const cookies = cookieJar("latest-city=x");
    const report = await clearVisitorData({
      local: {
        clear: () => {
          throw new DOMException("blocked", "SecurityError");
        },
      },
      cookies,
      caches: null,
    });

    expect(cookies.live.size).toBe(0);
    expect(report.failed).toEqual(["localStorage"]);
  });

  it("пустое устройство чистится без ошибок", async () => {
    const report = await clearVisitorData({
      local: memoryStorage({}),
      cookies: cookieJar(""),
      caches: cacheStore([]),
    });
    expect(report).toEqual({ cookies: [], caches: [], failed: [] });
  });
});

describe("cookieNames", () => {
  it("достаёт имена и не путается в значениях со знаком равенства", () => {
    expect(cookieNames("a=1; b=x=y;  c=; a=2")).toEqual(["a", "b", "c"]);
    expect(cookieNames("")).toEqual([]);
  });
});

describe("expiredCookie", () => {
  it("гасит куку на том же пути, где её ставит проект", () => {
    const cookie = expiredCookie("latest-city");
    expect(cookie.startsWith("latest-city=;")).toBe(true);
    expect(cookie).toContain("path=/");
    expect(cookie).toContain("max-age=0");
  });
});
