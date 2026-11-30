import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/middleware/fetchUserGeolocation", () => ({
  default: async () => undefined,
}));

import { proxy } from "@/proxy";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const lanNavigation = (path: string, ua: string, cookie?: string) =>
  new NextRequest(`http://172.31.240.1:5174${path}`, {
    headers: {
      "user-agent": ua,
      accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      ...(cookie ? { cookie } : {}),
    },
  });

const pageCookies = (res: Response): string =>
  res.headers.get("x-middleware-request-cookie") ?? "";

describe("proxy: раскладка на первом же запросе", () => {
  it("страница по http в сети видит device-type=mobile уже в этом запросе", async () => {
    const res = await proxy(lanNavigation("/uk", IPHONE));

    expect(res.headers.get("x-middleware-rewrite")).not.toBeNull();
    expect(pageCookies(res)).toContain("device-type=mobile");
    expect(res.cookies.get("device-type")?.value).toBe("mobile");
  });

  it("?device=mobile с компьютера сразу отдаёт мобильную раскладку и запоминает выбор", async () => {
    const res = await proxy(
      lanNavigation("/uk?device=mobile", WINDOWS, "device-type=desktop"),
    );

    expect(pageCookies(res)).toContain("device-type=mobile");
    expect(pageCookies(res)).not.toContain("device-type=desktop");
    expect(res.cookies.get("device-type")?.value).toBe("mobile");
    expect(res.cookies.get("device-force")?.value).toBe("mobile");
  });
});
