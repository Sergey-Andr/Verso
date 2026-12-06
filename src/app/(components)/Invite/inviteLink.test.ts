import { describe, expect, it } from "vitest";
import {
  buildInvite,
  cleanText,
  invitePath,
  invitePreviewPath,
  parseInvite,
  toStoredCity,
} from "@/app/(components)/Invite/inviteLink";
import { readOwnPlace } from "@/app/(components)/Invite/ownPlace";

const query = (path: string) => new URL(path, "https://x.test").searchParams;

const here = {
  cityLabel: "Клайпеда",
  lat: 55.703298,
  lon: 21.144279,
  geonameId: 598098,
};
const home = {
  cityLabel: "Київ",
  lat: 50.4501,
  lon: 30.5234,
  geonameId: 703448,
  role: { category: "family" as const, caption: "мама" },
  isHome: true,
};

describe("ссылка-приглашение: сборка и разбор", () => {
  it("разбор собранной ссылки возвращает те же места", () => {
    const invite = buildInvite(here, home, "мама");
    expect(invite).not.toBeNull();
    const path = invitePath(invite!, "ru");
    expect(path.startsWith("/ru/invite?")).toBe(true);

    expect(parseInvite(query(path))).toEqual({
      sender: { cityLabel: "Клайпеда", geonameId: 598098 },
      other: {
        cityLabel: "Київ",
        geonameId: 703448,
        caption: "мама",
        category: "family",
      },
    });
  });

  it("координат в адресе нет — ни точки GPS, ни огрублённой", () => {
    const path = invitePath(buildInvite(here, home, "мама")!, "uk");
    const params = query(path);
    for (const key of ["lat1", "lon1", "lat2", "lon2"])
      expect(params.has(key)).toBe(false);
    expect(path).not.toContain("55.7");
    expect(path).not.toContain("21.14");
    expect(params.get("id1")).toBe("598098");
    expect(params.get("id2")).toBe("703448");
  });

  it("у отправителя в адресе нет подписи и роли — только у второго места", () => {
    const params = query(invitePath(buildInvite(here, home, "мама")!, "uk"));
    expect(params.has("cap1")).toBe(false);
    expect(params.has("cat1")).toBe(false);
    expect(params.get("cat2")).toBe("family");
  });

  it("без отправителя или без его номера ссылки нет", () => {
    expect(parseInvite(new URLSearchParams("city2=Київ&id2=703448"))).toBe(null);
    expect(parseInvite(new URLSearchParams("city1=&id1=598098"))).toBe(null);
    expect(parseInvite(new URLSearchParams("city1=A"))).toBe(null);
  });

  it("испорченный номер места отбрасывается", () => {
    for (const bad of ["0", "-5", "12abc", "1.5", "9007199254740993", ""]) {
      expect(parseInvite(new URLSearchParams(`city1=A&id1=${bad}`))).toBe(null);
    }
  });

  it("второе место без номера просто отсутствует, отправитель остаётся", () => {
    const invite = parseInvite(
      new URLSearchParams("city1=A&id1=1&city2=B&id2=x"),
    );
    expect(invite?.other).toBe(null);
    expect(invite?.sender.cityLabel).toBe("A");
  });

  it("незнакомая категория роли стирается", () => {
    const invite = parseInvite(
      new URLSearchParams("city1=A&id1=1&city2=B&id2=2&cat2=colleagues"),
    );
    expect(invite?.other?.category).toBeUndefined();
  });

  it("повторённый параметр берётся первым значением", () => {
    const invite = parseInvite({ city1: ["A", "B"], id1: "1" });
    expect(invite?.sender.cityLabel).toBe("A");
  });
});

describe("ссылка-приглашение: текст из адреса", () => {
  it("управляющие и двунаправленные символы вырезаются, длина ограничена", () => {
    expect(cleanText("Ки‮ев\u0000​", 40)).toBe("Киев");
    expect(cleanText("  a \n\t b ", 40)).toBe("a b");
    expect(cleanText("x".repeat(100), 40)).toHaveLength(40);
    expect(cleanText(42, 40)).toBe("");
  });

  it("разметка в названии остаётся текстом и в адресе кодируется целиком", () => {
    const evil = '"><script>alert(1)</script>';
    const path = invitePath(
      buildInvite({ cityLabel: evil, lat: 1, lon: 2, geonameId: 5 }, null)!,
      "uk",
    );
    expect(path).not.toMatch(/[<>"' ]/);
    expect(parseInvite(query(path))?.sender.cityLabel).toBe(
      evil.slice(0, 40),
    );
  });

  it("адрес картинки превью кодирует подписи и несёт номера, а не координаты", () => {
    const invite = buildInvite(
      here,
      { ...home, cityLabel: "Біла Церква & <b>" },
      'мама "&" тато',
    )!;
    const preview = invitePreviewPath(invite, "uk")!;
    expect(preview.startsWith("/api/compare?")).toBe(true);
    expect(preview).not.toMatch(/[<>"' ]/);
    const params = query(preview);
    expect(params.get("city2")).toBe("Біла Церква & <b>");
    expect(params.get("cap2")).toBe('мама "&" тато');
    expect(params.get("lang")).toBe("uk");
    expect(params.get("id1")).toBe("598098");
    expect(params.has("lat1")).toBe(false);
  });

  it("без второго места картинки превью нет", () => {
    expect(invitePreviewPath(buildInvite(here, null)!, "uk")).toBe(null);
  });
});

describe("своё место получателя из cookie", () => {
  it("последний город важнее города первого захода", () => {
    const latest = JSON.stringify({ cityLabel: "Вильнюс", lat: 54.68, lon: 25.27 });
    const first = JSON.stringify({ cityEn: "Kaunas", lat: 54.9, lon: 23.9 });
    expect(readOwnPlace(latest, first)?.cityLabel).toBe("Вильнюс");
    expect(readOwnPlace(undefined, first)?.cityLabel).toBe("Kaunas");
  });

  it("испорченная cookie не ломает страницу", () => {
    expect(readOwnPlace("{", "not json")).toBe(null);
    expect(readOwnPlace(JSON.stringify({ lat: "x", lon: 1, cityEn: "A" }), undefined)).toBe(null);
  });
});

describe("ссылка-приглашение: номер GeoNames", () => {
  it("номер места проходит через ссылку и попадает в сохраняемый город", () => {
    const parsed = parseInvite(query(invitePath(buildInvite(here, home)!, "uk")));
    expect(parsed?.sender.geonameId).toBe(598098);
    expect(parsed?.other?.geonameId).toBe(703448);
    expect(
      toStoredCity({ ...parsed!.sender, lat: 55.70329, lon: 21.14428 }),
    ).toEqual({
      cityLabel: "Клайпеда",
      lat: 55.70329,
      lon: 21.14428,
      geonameId: 598098,
    });
  });

  it("место без номера в ссылку не попадает, и ссылка не собирается", () => {
    const { geonameId: _sender, ...bareHere } = here;
    const { geonameId: _other, ...bareHome } = home;
    expect(buildInvite(bareHere, null)).toBe(null);
    expect(buildInvite(here, bareHome, "мама")).toBe(null);
  });

  it("своё место получателя берёт номер из cookie", () => {
    const latest = JSON.stringify({
      cityLabel: "Клайпеда",
      lat: 55.72,
      lon: 21.12,
      geonameId: 598098,
    });
    expect(readOwnPlace(latest, undefined)?.geonameId).toBe(598098);
  });
});
