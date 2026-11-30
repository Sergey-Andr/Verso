import { NextRequest } from "next/server";
import { USER_AGENT } from "@/constants";

type DeviceType = "mobile" | "desktop";

type UserAgentCookie = {
  name: typeof USER_AGENT;
  value: DeviceType;
} | null;

const FORCE_DEVICE = "device-force";

type DeviceQuery = DeviceType | "auto" | null;

const deviceQuery = (req: NextRequest): DeviceQuery => {
  const query = req.nextUrl.searchParams.get("device");
  return query === "mobile" || query === "desktop" || query === "auto"
    ? query
    : null;
};

const resolveForced = (req: NextRequest): DeviceType | null => {
  const query = deviceQuery(req);
  if (query === "auto") return null;
  if (query) return query;

  const stored = req.cookies.get(FORCE_DEVICE)?.value;
  return stored === "mobile" || stored === "desktop" ? stored : null;
};

export const isDocumentNavigation = (req: NextRequest): boolean => {
  const dest = req.headers.get("sec-fetch-dest");
  if (dest !== null) return dest === "document";

  if (req.method !== "GET" && req.method !== "HEAD") return false;
  if (req.headers.get("rsc") !== null) return false;
  if (req.headers.get("next-router-prefetch") !== null) return false;
  return (req.headers.get("accept") ?? "").includes("text/html");
};

export const resolveForceDeviceCookie = (
  req: NextRequest,
): { name: typeof FORCE_DEVICE; value: string; clear: boolean } | null => {
  const query = deviceQuery(req);
  if (query === "auto") return { name: FORCE_DEVICE, value: "", clear: true };
  if (query) return { name: FORCE_DEVICE, value: query, clear: false };
  return null;
};

export function resolveUserAgentCookie(req: NextRequest): UserAgentCookie {
  if (!deviceQuery(req) && !isDocumentNavigation(req)) return null;

  const forced = resolveForced(req);
  const ua = req.headers.get("user-agent") ?? "";
  const device: DeviceType =
    forced ??
    (/Mobile|Tablet|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "desktop");

  const existing = req.cookies.get(USER_AGENT)?.value;
  if (existing === device) return null;

  return { name: USER_AGENT, value: device };
}

export const withRequestCookie = (
  header: string | null,
  name: string,
  value: string,
): string => {
  const kept = (header ?? "")
    .split(/; */)
    .filter((pair) => pair && pair.split("=")[0] !== name);
  return [...kept, `${name}=${value}`].join("; ");
};
