import { describe, expect, it } from "vitest";
import { resolveAddress } from "@/middleware/getRewriteUrl";
import type { NextRequest } from "next/server";

const request = (
  pathname: string,
  { cookie, accept }: { cookie?: string; accept?: string } = {},
): NextRequest => {
  const url = new URL(`https://esverso.com${pathname}`);
  return {
    nextUrl: { pathname: url.pathname, clone: () => new URL(url) },
    cookies: { get: (name: string) => (cookie ? { name, value: cookie } : undefined) },
    headers: { get: (name: string) => (name === "accept-language" ? (accept ?? null) : null) },
  } as unknown as NextRequest;
};

describe("resolveAddress", () => {
  it("адрес с языком переписывается на внутренний маршрут", () => {
    const result = resolveAddress(request("/uk/погода/Київ/50.45/30.52"));

    expect(result.kind).toBe("rewrite");
    if (result.kind !== "rewrite") return;
    expect(result.lang).toBe("uk");
    expect(decodeURIComponent(result.url.pathname)).toBe(
      "/weather/Київ/50.45/30.52",
    );
  });

  it("английский адрес ведёт на тот же внутренний маршрут", () => {
    const result = resolveAddress(request("/en/weather/Kyiv/50.45/30.52"));

    expect(result.kind).toBe("rewrite");
    if (result.kind !== "rewrite") return;
    expect(result.lang).toBe("en");
    expect(result.url.pathname).toBe("/weather/Kyiv/50.45/30.52");
  });

  it("адрес без языка уводит редиректом на язык посетителя", () => {
    const result = resolveAddress(
      request("/погода/Київ/50.45/30.52", { cookie: "ru" }),
    );

    expect(result.kind).toBe("redirect");
    if (result.kind !== "redirect") return;
    expect(result.lang).toBe("ru");
    expect(decodeURIComponent(result.url.pathname)).toBe(
      "/ru/погода/Київ/50.45/30.52",
    );
  });

  it("корень уходит на язык из cookie, а без cookie — из заголовка браузера", () => {
    const stored = resolveAddress(request("/", { cookie: "en" }));
    expect(stored.kind).toBe("redirect");
    if (stored.kind === "redirect") expect(stored.url.pathname).toBe("/en");

    const byHeader = resolveAddress(request("/", { accept: "ru-RU,ru;q=0.9" }));
    expect(byHeader.kind).toBe("redirect");
    if (byHeader.kind === "redirect") expect(byHeader.url.pathname).toBe("/ru");

    const fallback = resolveAddress(request("/", { accept: "de-DE" }));
    expect(fallback.kind).toBe("redirect");
    if (fallback.kind === "redirect") expect(fallback.url.pathname).toBe("/uk");
  });

  it("файлы из public не трогаются вовсе", () => {
    for (const file of [
      "/sw.js",
      "/weather/0.png",
      "/shared/wind.png",
      "/manifest.webmanifest",
      "/apple-touch-icon.png",
    ]) {
      expect(resolveAddress(request(file)).kind, file).toBe("pass");
    }
  });

  it("координаты с точкой файлом не считаются", () => {
    expect(resolveAddress(request("/uk/погода/Київ/50.45/30.52")).kind).toBe(
      "rewrite",
    );
  });

  it("адрес с номером места и адрес из одного названия переписываются на внутренние маршруты", () => {
    const byId = resolveAddress(request("/uk/погода/Київ/703448"));
    expect(byId.kind).toBe("rewrite");
    if (byId.kind === "rewrite")
      expect(decodeURIComponent(byId.url.pathname)).toBe("/weather/Київ/703448");

    const byName = resolveAddress(request("/uk/погода/Київ"));
    expect(byName.kind).toBe("rewrite");
    if (byName.kind === "rewrite")
      expect(decodeURIComponent(byName.url.pathname)).toBe("/weather/Київ");
  });

  it("адрес без названия города пропускается дальше и оборачивается 404", () => {
    expect(resolveAddress(request("/uk/погода")).kind).toBe("pass");
  });

  it("старый адрес политики уводит на новый, сохраняя язык адреса", () => {
    for (const lang of ["uk", "ru", "en"]) {
      const result = resolveAddress(request(`/${lang}/privacy`, { cookie: "uk" }));
      expect(result.kind, lang).toBe("redirect");
      if (result.kind !== "redirect") continue;
      expect(result.lang).toBe(lang);
      expect(result.url.pathname).toBe(`/${lang}/policy`);
    }
  });

  it("старый адрес политики без языка уводит одним шагом на язык посетителя", () => {
    const result = resolveAddress(request("/privacy", { cookie: "en" }));

    expect(result.kind).toBe("redirect");
    if (result.kind !== "redirect") return;
    expect(result.url.pathname).toBe("/en/policy");
  });

  it("новый адрес политики переписывается на внутренний маршрут", () => {
    const result = resolveAddress(request("/ru/policy"));

    expect(result.kind).toBe("rewrite");
    if (result.kind !== "rewrite") return;
    expect(result.url.pathname).toBe("/policy");
  });
});
