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

const here = { cityLabel: "Клайпеда", lat: 55.703298, lon: 21.144279 };
const home = {
  cityLabel: "Київ",
  lat: 50.4501,
  lon: 30.5234,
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
      sender: { cityLabel: "Клайпеда", lat: 55.7, lon: 21.14 },
      other: {
        cityLabel: "Київ",
        lat: 50.45,
        lon: 30.52,
        caption: "мама",
        category: "family",
      },
    });
  });

  it("координаты отправителя в адресе — две цифры после точки, а не точка GPS", () => {
    const path = invitePath(buildInvite(here, null)!, "uk");
    const params = query(path);
    expect(params.get("lat1")).toBe("55.70");
    expect(params.get("lon1")).toBe("21.14");
    expect(path).not.toContain("703298");
  });

  it("у отправителя в адресе нет подписи и роли — только у второго места", () => {
    const params = query(invitePath(buildInvite(here, home, "мама")!, "uk"));
    expect(params.has("cap1")).toBe(false);
    expect(params.has("cat1")).toBe(false);
    expect(params.get("cat2")).toBe("family");
  });

  it("без отправителя ссылки нет", () => {
    expect(parseInvite(new URLSearchParams("city2=Київ&lat2=50&lon2=30"))).toBe(
      null,
    );
    expect(parseInvite(new URLSearchParams("city1=&lat1=50&lon1=30"))).toBe(
      null,
    );
  });

  it("координаты вне диапазона и не числа отбрасываются", () => {
    for (const bad of [
      "lat1=91&lon1=10",
      "lat1=10&lon1=181",
      "lat1=1e2&lon1=10",
      "lat1=0x10&lon1=10",
      "lat1=Infinity&lon1=10",
      "lat1=&lon1=10",
      "lat1=10;alert(1)&lon1=10",
    ]) {
      expect(parseInvite(new URLSearchParams(`city1=A&${bad}`))).toBe(null);
    }
  });

  it("второе место без координат просто отсутствует, отправитель остаётся", () => {
    const invite = parseInvite(
      new URLSearchParams("city1=A&lat1=1&lon1=2&city2=B&lat2=x&lon2=3"),
    );
    expect(invite?.other).toBe(null);
    expect(invite?.sender.cityLabel).toBe("A");
  });

  it("незнакомая категория роли стирается", () => {
    const invite = parseInvite(
      new URLSearchParams(
        "city1=A&lat1=1&lon1=2&city2=B&lat2=3&lon2=4&cat2=colleagues",
      ),
    );
    expect(invite?.other?.category).toBeUndefined();
  });

  it("повторённый параметр берётся первым значением", () => {
    const invite = parseInvite({
      city1: ["A", "B"],
      lat1: "1",
      lon1: "2",
    });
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
      buildInvite({ cityLabel: evil, lat: 1, lon: 2 }, null)!,
      "uk",
    );
    expect(path).not.toMatch(/[<>"' ]/);
    expect(parseInvite(query(path))?.sender.cityLabel).toBe(
      evil.slice(0, 40),
    );
  });

  it("адрес картинки превью кодирует подписи и не содержит сырых символов", () => {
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
    expect(params.get("lat1")).toBe("55.70");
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

describe("readOwnPlace", () => {
  it("точку GPS из старой cookie отдаёт огрублённой", async () => {
    const { readOwnPlace } = await import("@/app/(components)/Invite/ownPlace");
    const own = readOwnPlace(
      JSON.stringify({ cityLabel: "Клайпеда", lat: 55.7176832, lon: 21.1349215 }),
      undefined,
    );
    expect(own).toMatchObject({ lat: 55.72, lon: 21.13 });
  });
});

describe("ссылка-приглашение: номер GeoNames", () => {
  it("номер места проходит через ссылку и попадает в сохраняемый город", () => {
    const invite = buildInvite(
      { ...here, geonameId: 598098 },
      { ...home, geonameId: 703448 },
    );
    const parsed = parseInvite(query(invitePath(invite!, "uk")));
    expect(parsed?.sender.geonameId).toBe(598098);
    expect(parsed?.other?.geonameId).toBe(703448);
    expect(toStoredCity(parsed!.sender)).toEqual({
      cityLabel: "Клайпеда",
      lat: 55.7,
      lon: 21.14,
      geonameId: 598098,
    });
  });

  it("место без номера даёт ссылку без параметра, испорченный номер отбрасывается", () => {
    const path = invitePath(buildInvite(here, null)!, "uk");
    expect(query(path).has("id1")).toBe(false);
    const parsed = parseInvite(query(`${path}&id1=12abc`));
    expect(parsed?.sender).not.toHaveProperty("geonameId");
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
