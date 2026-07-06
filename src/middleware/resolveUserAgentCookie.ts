import { NextRequest } from "next/server";
import { USER_AGENT } from "@/constants";

type DeviceType = "mobile" | "desktop";

type UserAgentCookie = {
  name: typeof USER_AGENT;
  value: DeviceType;
} | null;

const FORCE_DEVICE = "device-force";

const resolveForced = (req: NextRequest): DeviceType | null => {
  const query = req.nextUrl.searchParams.get("device");
  if (query === "auto") return null;
  if (query === "mobile" || query === "desktop") return query;

  const stored = req.cookies.get(FORCE_DEVICE)?.value;
  return stored === "mobile" || stored === "desktop" ? stored : null;
};

export const resolveForceDeviceCookie = (
  req: NextRequest,
): { name: typeof FORCE_DEVICE; value: string; clear: boolean } | null => {
  const query = req.nextUrl.searchParams.get("device");
  if (query === "auto") return { name: FORCE_DEVICE, value: "", clear: true };
  if (query === "mobile" || query === "desktop")
    return { name: FORCE_DEVICE, value: query, clear: false };
  return null;
};

export function resolveUserAgentCookie(req: NextRequest): UserAgentCookie {
  if (req.headers.get("sec-fetch-dest") !== "document") return null;

  const forced = resolveForced(req);
  const ua = req.headers.get("user-agent") ?? "";
  const device: DeviceType =
    forced ??
    (/Mobile|Tablet|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "desktop");

  const existing = req.cookies.get(USER_AGENT)?.value;
  if (existing === device) return null;

  return { name: USER_AGENT, value: device };
}
