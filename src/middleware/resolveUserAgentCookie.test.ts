import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  isDocumentNavigation,
  resolveForceDeviceCookie,
  resolveUserAgentCookie,
  withRequestCookie,
} from "@/middleware/resolveUserAgentCookie";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const NAVIGATION_ACCEPT =
  "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

const request = (
  url: string,
  headers: Record<string, string>,
  method = "GET",
): NextRequest => new NextRequest(url, { headers, method });

const lanNavigation = (path: string, ua: string, extra: Record<string, string> = {}) =>
  request(`http://172.31.240.1:5174${path}`, {
    "user-agent": ua,
    accept: NAVIGATION_ACCEPT,
    ...extra,
  });

describe("isDocumentNavigation", () => {
  it("при Sec-Fetch-Dest решает только он", () => {
    expect(
      isDocumentNavigation(
        request("https://esverso.com/uk", {
          "sec-fetch-dest": "document",
        }),
      ),
    ).toBe(true);
    expect(
      isDocumentNavigation(
        request("https://esverso.com/uk", {
          "sec-fetch-dest": "empty",
          accept: NAVIGATION_ACCEPT,
        }),
      ),
    ).toBe(false);
  });

  it("без Sec-Fetch-* переход на страницу узнаётся по Accept text/html", () => {
    expect(isDocumentNavigation(lanNavigation("/uk", IPHONE))).toBe(true);
  });

  it("без Sec-Fetch-* запрос RSC и предзагрузка не считаются переходом", () => {
    expect(
      isDocumentNavigation(lanNavigation("/uk", IPHONE, { rsc: "1" })),
    ).toBe(false);
    expect(
      isDocumentNavigation(
        lanNavigation("/uk", IPHONE, { "next-router-prefetch": "1" }),
      ),
    ).toBe(false);
  });

  it("без Sec-Fetch-* картинка и POST не считаются переходом", () => {
    expect(
      isDocumentNavigation(
        request("http://172.31.240.1:5174/images/sky.webp", {
          accept: "image/avif,image/webp,*/*",
        }),
      ),
    ).toBe(false);
    expect(
      isDocumentNavigation(
        request(
          "http://172.31.240.1:5174/uk",
          { accept: NAVIGATION_ACCEPT },
          "POST",
        ),
      ),
    ).toBe(false);
  });
});

describe("resolveUserAgentCookie", () => {
  it("по http в сети телефон получает мобильную раскладку", () => {
    expect(resolveUserAgentCookie(lanNavigation("/uk", IPHONE))).toEqual({
      name: "device-type",
      value: "mobile",
    });
  });

  it("по http в сети компьютер получает десктопную раскладку", () => {
    expect(resolveUserAgentCookie(lanNavigation("/uk", WINDOWS))).toEqual({
      name: "device-type",
      value: "desktop",
    });
  });

  it("на https поведение прежнее: решает Sec-Fetch-Dest", () => {
    expect(
      resolveUserAgentCookie(
        request("https://esverso.com/uk", {
          "user-agent": IPHONE,
          "sec-fetch-dest": "document",
        }),
      ),
    ).toEqual({ name: "device-type", value: "mobile" });
    expect(
      resolveUserAgentCookie(
        request("https://esverso.com/uk", {
          "user-agent": IPHONE,
          "sec-fetch-dest": "image",
        }),
      ),
    ).toBeNull();
  });

  it("запрос RSC не перезаписывает cookie", () => {
    expect(
      resolveUserAgentCookie(
        lanNavigation("/uk", IPHONE, { rsc: "1", cookie: "device-type=desktop" }),
      ),
    ).toBeNull();
  });

  it("?device=mobile действует даже без признаков перехода", () => {
    const req = request("http://172.31.240.1:5174/uk?device=mobile", {
      "user-agent": WINDOWS,
    });
    expect(resolveUserAgentCookie(req)).toEqual({
      name: "device-type",
      value: "mobile",
    });
    expect(resolveForceDeviceCookie(req)).toEqual({
      name: "device-force",
      value: "mobile",
      clear: false,
    });
  });

  it("?device=auto возвращает определение по User-Agent", () => {
    const req = lanNavigation("/uk?device=auto", IPHONE, {
      cookie: "device-force=desktop; device-type=desktop",
    });
    expect(resolveUserAgentCookie(req)).toEqual({
      name: "device-type",
      value: "mobile",
    });
  });

  it("сохранённый device-force держит раскладку на следующих переходах", () => {
    expect(
      resolveUserAgentCookie(
        lanNavigation("/uk", WINDOWS, { cookie: "device-force=mobile" }),
      ),
    ).toEqual({ name: "device-type", value: "mobile" });
  });

  it("совпадающий cookie не переставляется", () => {
    expect(
      resolveUserAgentCookie(
        lanNavigation("/uk", IPHONE, { cookie: "device-type=mobile" }),
      ),
    ).toBeNull();
  });
});

describe("withRequestCookie", () => {
  it("заменяет прежнее значение, а не дописывает второе", () => {
    expect(
      withRequestCookie("a=1; device-type=desktop; b=2", "device-type", "mobile"),
    ).toBe("a=1; b=2; device-type=mobile");
  });

  it("работает без заголовка cookie", () => {
    expect(withRequestCookie(null, "device-type", "mobile")).toBe(
      "device-type=mobile",
    );
  });
});
