type ClearableStorage = Pick<Storage, "clear">;

type CacheStore = {
  keys: () => Promise<string[]>;
  delete: (name: string) => Promise<boolean>;
};

type CookieJar = {
  read: () => string;
  write: (cookie: string) => void;
};

export type VisitorDataTargets = {
  local?: ClearableStorage | null;
  session?: ClearableStorage | null;
  cookies?: CookieJar | null;
  caches?: CacheStore | null;
};

export type ClearReport = {
  cookies: string[];
  caches: string[];
  failed: string[];
};

export const cookieNames = (header: string): string[] =>
  Array.from(
    new Set(
      header
        .split(";")
        .map((part) => part.split("=")[0]?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  );

export const expiredCookie = (name: string): string =>
  `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/`;

export const clearVisitorData = async ({
  local,
  session,
  cookies,
  caches,
}: VisitorDataTargets): Promise<ClearReport> => {
  const report: ClearReport = { cookies: [], caches: [], failed: [] };

  for (const [label, storage] of [
    ["localStorage", local],
    ["sessionStorage", session],
  ] as const) {
    if (!storage) continue;
    try {
      storage.clear();
    } catch {
      report.failed.push(label);
    }
  }

  if (cookies) {
    try {
      for (const name of cookieNames(cookies.read())) {
        cookies.write(expiredCookie(name));
        report.cookies.push(name);
      }
    } catch {
      report.failed.push("cookies");
    }
  }

  if (caches) {
    try {
      const names = await caches.keys();
      for (const name of names) {
        if (await caches.delete(name)) report.caches.push(name);
      }
    } catch {
      report.failed.push("caches");
    }
  }

  return report;
};

const safe = <T>(read: () => T): T | null => {
  try {
    return read();
  } catch {
    return null;
  }
};

export const browserTargets = (): VisitorDataTargets => ({
  local: safe(() => window.localStorage),
  session: safe(() => window.sessionStorage),
  cookies: {
    read: () => document.cookie,
    write: (cookie) => {
      document.cookie = cookie;
    },
  },
  caches: typeof caches === "undefined" ? null : caches,
});
