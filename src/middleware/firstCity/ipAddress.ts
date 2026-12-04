export type ParsedIp =
  | { kind: "v4"; value: number }
  | { kind: "v6"; hi: number; lo: number; groups: number[] };

const parseV4 = (ip: string): number | null => {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }
  return value;
};

const expandV6 = (ip: string): number[] | null => {
  const [head, tail, extra] = ip.split("::");
  if (extra !== undefined) return null;
  const left = head ? head.split(":") : [];
  const right = tail !== undefined && tail ? tail.split(":") : [];
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? missing !== 0 : missing < 1) return null;
  const groups = [
    ...left,
    ...Array(tail === undefined ? 0 : missing).fill("0"),
    ...right,
  ];
  const values = groups.map((g) =>
    /^[0-9a-f]{1,4}$/i.test(g) ? parseInt(g, 16) : NaN,
  );
  return values.some(Number.isNaN) ? null : values;
};

export const parseIp = (raw: string | null | undefined): ParsedIp | null => {
  if (!raw) return null;
  const ip = raw
    .trim()
    .replace(/^\[|\]$/g, "")
    .split("%")[0];
  if (ip.includes(".") && !ip.includes(":")) {
    const value = parseV4(ip);
    return value === null ? null : { kind: "v4", value };
  }
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) {
    const value = parseV4(mapped[1]);
    return value === null ? null : { kind: "v4", value };
  }
  const groups = expandV6(ip);
  if (!groups) return null;
  return {
    kind: "v6",
    hi: (groups[0] * 65536 + groups[1]) >>> 0,
    lo: (groups[2] * 65536 + groups[3]) >>> 0,
    groups,
  };
};

export const clientIp = (forwardedFor: string | null): string | null => {
  const first = forwardedFor?.split(",")[0]?.trim();
  return first && first !== "::1" ? first : null;
};
