import { describe, expect, it } from "vitest";
import ru from "@/locales/ru/translation.json";
import {
  buildInvite,
  parseInvite,
} from "@/app/(components)/Invite/inviteLink";
import { inviteMetadata } from "@/app/(components)/Invite/inviteMetadata";
import { pickOwnSides } from "@/app/(components)/Invite/pickOwnSides";

const t = (key: string, vars: Record<string, string> = {}) => {
  const raw = key
    .split(".")
    .reduce<any>((node, part) => (node == null ? node : node[part]), ru);
  return typeof raw === "string"
    ? raw.replace(/{{(\w+)}}/g, (_, name) => vars[name] ?? "")
    : key;
};

const here = { cityLabel: "Клайпеда", lat: 55.7033, lon: 21.1443 };
const home = {
  cityLabel: "Киев",
  lat: 50.4501,
  lon: 30.5234,
  role: { category: "family" as const, caption: "мама" },
};

describe("метаданные приглашения", () => {
  it("превью называет два места и показывает рендер сравнения", () => {
    const meta = inviteMetadata(buildInvite(here, home, "мама")!, "ru", t);
    expect(meta.title).toBe("Погода: Клайпеда и Киев");
    expect(meta.openGraph?.title).toBe("Погода: Клайпеда и Киев");
    expect(meta.description).toBe(ru.invite.meta_description);

    const [image] = meta.openGraph?.images as any[];
    expect(image.url).toMatch(/^\/api\/compare\?/);
    expect(image.width).toBe(1080);
    expect(image.height).toBe(1440);
    expect(image.alt).toBe(ru.compare.aria_scene);
    expect((meta.twitter as any).card).toBe("summary_large_image");
  });

  it("страница приглашения закрыта от индексации", () => {
    const meta = inviteMetadata(buildInvite(here, home)!, "ru", t);
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("без второго места — одно название и иконка вместо рендера", () => {
    const meta = inviteMetadata(buildInvite(here, null)!, "ru", t);
    expect(meta.title).toBe("Погода: Клайпеда и у вас");
    const [image] = meta.openGraph?.images as any[];
    expect(image.url).toBe("/web-app-manifest-512x512.png");
    expect((meta.twitter as any).card).toBe("summary");
  });

  it("все адреса в метаданных относительные: схему вроде javascript: подставить нечем", () => {
    const invite = parseInvite(
      new URLSearchParams(
        "city1=javascript:alert(1)&lat1=1&lon1=2&city2=//evil.test&lat2=3&lon2=4",
      ),
    )!;
    const meta = inviteMetadata(invite, "ru", t);
    const [image] = meta.openGraph?.images as any[];
    expect(String(meta.openGraph?.url)).toMatch(/^\/ru\/invite\?/);
    expect(image.url).toMatch(/^\/api\/compare\?/);
    expect(meta.title).toBe("Погода: javascript:alert(1) и //evil.test");
  });
});

describe("кто стоит слева у получателя", () => {
  const invite = buildInvite(here, home, "мама")!;

  it("своё место из cookie — первым, город отправителя в выбор не попадает", () => {
    const own = { cityLabel: "Вильнюс", lat: 54.68, lon: 25.27 };
    const saved = [{ cityLabel: "Клайпеда", lat: 55.7, lon: 21.14 }, home];
    const sides = pickOwnSides(invite, own, saved);
    expect(sides.options.map((city) => city.cityLabel)).toEqual([
      "Вильнюс",
      "Киев",
    ]);
    expect(sides.fallback).toBe(null);
  });

  it("получатель в том же городе и без своих мест — живая пара отправителя", () => {
    const sides = pickOwnSides(invite, { ...here }, []);
    expect(sides.options).toEqual([]);
    expect(sides.fallback?.city.cityLabel).toBe("Киев");
    expect(sides.fallback?.caption).toBe("мама");
  });

  it("сохранённый город, совпавший с cookie, не дублируется", () => {
    const own = { cityLabel: "Вильнюс", lat: 54.68, lon: 25.27 };
    const sides = pickOwnSides(invite, own, [{ ...own, lat: 54.681 }]);
    expect(sides.options).toHaveLength(1);
  });
});
