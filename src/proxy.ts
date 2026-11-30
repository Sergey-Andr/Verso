import { NextRequest, NextResponse } from "next/server";
import fetchUserGeolocation from "@/middleware/fetchUserGeolocation";
import { resolveAddress } from "@/middleware/getRewriteUrl";
import {
  resolveForceDeviceCookie,
  resolveUserAgentCookie,
  withRequestCookie,
} from "@/middleware/resolveUserAgentCookie";
import { FIRST_CITY, HUNDRED_YEARS_STORE, LATEST_CITY } from "@/constants";
import { coarsenedLatestCity } from "@/middleware/coarsenLatestCity";
import { DEFAULT_LANG_STORE_NAME, LANG_HEADER } from "@/constants/i18n";

export async function proxy(req: NextRequest) {
  await fetchUserGeolocation(req);

  const requestHeaders = new Headers(req.headers);
  const uaCookie = resolveUserAgentCookie(req);

  if (uaCookie) {
    requestHeaders.set(
      "cookie",
      withRequestCookie(
        requestHeaders.get("cookie"),
        uaCookie.name,
        uaCookie.value,
      ),
    );
  }

  const address = resolveAddress(req);

  if (address.kind === "redirect") {
    const redirectRes = NextResponse.redirect(address.url, 308);
    redirectRes.cookies.set(DEFAULT_LANG_STORE_NAME, address.lang, {
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
    return redirectRes;
  }

  if (address.kind === "rewrite") {
    requestHeaders.set(LANG_HEADER, address.lang);
  }

  const res =
    address.kind === "rewrite"
      ? NextResponse.rewrite(address.url, {
          request: { headers: requestHeaders },
        })
      : NextResponse.next({ request: { headers: requestHeaders } });

  if (address.kind === "rewrite") {
    res.cookies.set(DEFAULT_LANG_STORE_NAME, address.lang, {
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
  }

  if (uaCookie) {
    res.cookies.set(uaCookie.name, uaCookie.value, {
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
  }

  const forceCookie = resolveForceDeviceCookie(req);
  if (forceCookie) {
    if (forceCookie.clear) {
      res.cookies.delete(forceCookie.name);
    } else {
      res.cookies.set(forceCookie.name, forceCookie.value, {
        maxAge: 24 * 60 * 60,
        path: "/",
      });
    }
  }

  const fc = req.cookies.get(FIRST_CITY)?.value;
  if (fc) {
    res.cookies.set(FIRST_CITY, fc, {
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
  }

  const latest = coarsenedLatestCity(req.cookies.get(LATEST_CITY)?.value);
  if (latest) {
    res.cookies.set(LATEST_CITY, latest, {
      maxAge: HUNDRED_YEARS_STORE / 1000,
      path: "/",
      sameSite: "lax",
      secure: (
        req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol
      ).startsWith("https"),
    });
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|\\.well-known|manifest|sitemap|robots).*)",
  ],
};
