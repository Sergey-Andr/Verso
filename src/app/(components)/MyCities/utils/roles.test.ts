import { describe, expect, it } from "vitest";
import {
  CAPTION_MAX_LENGTH,
  moveHome,
  readStoredCities,
  setRole,
  sortCities,
  withHomeMark,
} from "@/app/(components)/MyCities/utils/roles";
import {
  ROLE_CATEGORIES,
  RoleCategory,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

let point = 0;

const city = (
  cityLabel: string,
  category?: RoleCategory,
  extra: Partial<StoredCity> = {},
): StoredCity => {
  point += 1;
  return {
    cityLabel,
    lat: point,
    lon: point * 2,
    ...(category ? { role: { category } } : {}),
    ...extra,
  };
};

const homeOf = (cities: StoredCity[]) =>
  cities.find((entry) => entry.isHome)?.cityLabel ?? null;

describe("withHomeMark", () => {
  it("ставит отметку на первый сохранённый город с категорией вне «моё»", () => {
    const cities = withHomeMark([
      city("Клайпеда", "mine"),
      city("Київ", "family"),
      city("Львів", "friends"),
    ]);

    expect(homeOf(cities)).toBe("Київ");
    expect(cities.filter((entry) => entry.isHome)).toHaveLength(1);
  });

  it("город без роли отметку не получает, даже если стоит в списке первым", () => {
    const cities = withHomeMark([
      city("Клайпеда"),
      city("Бровари"),
      city("Київ", "places"),
    ]);

    expect(homeOf(cities)).toBe("Київ");
  });

  it("не отмечает домом ни один город, если подходящих нет", () => {
    const cities = withHomeMark([city("Клайпеда"), city("Вільнюс", "mine")]);

    expect(homeOf(cities)).toBeNull();
  });

  it("сохраняет отметку, перенесённую человеком на более поздний город", () => {
    const cities = withHomeMark([
      city("Київ", "family"),
      city("Львів", "friends", { isHome: true }),
    ]);

    expect(homeOf(cities)).toBe("Львів");
  });

  it("после удаления отмеченного города отметка уходит на первый оставшийся подходящий", () => {
    const withHome = withHomeMark([
      city("Київ", "family"),
      city("Львів", "friends", { isHome: true }),
    ]);
    const left = withHome.filter((entry) => entry.cityLabel !== "Львів");

    expect(homeOf(withHomeMark(left))).toBe("Київ");
  });

  it("снимает отметку с города, потерявшего право на неё, и отдаёт её следующему", () => {
    const cities = withHomeMark([
      city("Львів", "mine", { isHome: true }),
      city("Київ", "family"),
    ]);

    expect(homeOf(cities)).toBe("Київ");
  });
});

describe("moveHome", () => {
  it("переносит отметку на выбранный город", () => {
    const cities = withHomeMark([
      city("Київ", "family"),
      city("Львів", "friends"),
    ]);
    const target = cities.find((entry) => entry.cityLabel === "Львів")!;

    expect(homeOf(moveHome(cities, target))).toBe("Львів");
  });

  it("не переносит отметку на город без роли и на город категории «моё»", () => {
    const cities = withHomeMark([
      city("Київ", "family"),
      city("Клайпеда"),
      city("Вільнюс", "mine"),
    ]);

    expect(homeOf(moveHome(cities, cities[1]))).toBe("Київ");
    expect(homeOf(moveHome(cities, cities[2]))).toBe("Київ");
  });
});

describe("setRole", () => {
  it("назначение первой роли сразу даёт списку второе место", () => {
    const cities = withHomeMark([city("Клайпеда"), city("Київ")]);
    expect(homeOf(cities)).toBeNull();

    const next = setRole(cities, cities[1], {
      category: "family",
      caption: "мама",
    });

    expect(homeOf(next)).toBe("Київ");
  });
});

describe("sortCities", () => {
  it("ставит дом первым, дальше группы по категориям, города без роли — последними", () => {
    const cities = withHomeMark([
      city("Одеса", "places"),
      city("Клайпеда"),
      city("Вільнюс", "mine"),
      city("Київ", "family"),
      city("Львів", "friends"),
    ]);

    expect(sortCities(cities).map((entry) => entry.cityLabel)).toEqual([
      "Одеса",
      "Вільнюс",
      "Київ",
      "Львів",
      "Клайпеда",
    ]);
  });

  it("внутри группы сохраняет порядок добавления", () => {
    const cities = withHomeMark([
      city("Вільнюс", "mine"),
      city("Клайпеда", "mine"),
      city("Київ", "family"),
    ]);

    expect(sortCities(cities).map((entry) => entry.cityLabel)).toEqual([
      "Київ",
      "Вільнюс",
      "Клайпеда",
    ]);
  });
});

describe("readStoredCities", () => {
  it("читает записи, сделанные до появления ролей, и не заводит им роль", () => {
    const cities = readStoredCities([
      { cityLabel: "Київ", country: "Україна", lat: 50.45, lon: 30.52 },
    ]);

    expect(cities).toHaveLength(1);
    expect(cities[0].role).toBeUndefined();
    expect(cities[0].isHome).toBeUndefined();
  });

  it("отбрасывает неизвестную категорию и обрезает слишком длинную подпись", () => {
    const cities = readStoredCities([
      { cityLabel: "Львів", lat: 49.8, lon: 24, role: { category: "colleagues" } },
      {
        cityLabel: "Київ",
        lat: 50.45,
        lon: 30.52,
        role: { category: "family", caption: "мамина квартира на Лівому" },
      },
    ]);

    expect(cities[0].role).toBeUndefined();
    expect(cities[1].role?.caption).toHaveLength(CAPTION_MAX_LENGTH);
  });

  it("точку GPS из старых записей отдаёт огрублённой, город из поиска — как есть", () => {
    const cities = readStoredCities([
      { cityLabel: "Дім", lat: 55.7176832, lon: 21.1349215 },
      { cityLabel: "Chamonix", lat: 45.92375, lon: 6.86933 },
    ]);

    expect(cities.map(({ lat, lon }) => [lat, lon])).toEqual([
      [55.72, 21.13],
      [45.92375, 6.86933],
    ]);
  });

  it("сохраняет номер GeoNames и отбрасывает испорченный", () => {
    const cities = readStoredCities([
      { cityLabel: "Клайпеда", lat: 55.72, lon: 21.12, geonameId: 598098 },
      { cityLabel: "Київ", lat: 50.45, lon: 30.52, geonameId: "мусор" },
      { cityLabel: "Львів", lat: 49.84, lon: 24.03 },
    ]);

    expect(cities.map((city) => city.geonameId)).toEqual([
      598098,
      undefined,
      undefined,
    ]);
    expect(cities[1]).not.toHaveProperty("geonameId");
  });

  it("не падает на мусоре вместо списка и на записи без координат", () => {
    expect(readStoredCities(null)).toEqual([]);
    expect(readStoredCities("сломано")).toEqual([]);
    expect(readStoredCities([{ cityLabel: "Київ" }])).toEqual([]);
  });
});

describe("подписи сайдбара", () => {
  const locales = { uk, ru, en } as Record<string, Record<string, any>>;

  const paths = (node: unknown, prefix = ""): string[] => {
    if (typeof node !== "object" || node === null) return [prefix];
    return Object.entries(node).flatMap(([key, value]) =>
      paths(value, prefix ? `${prefix}.${key}` : key),
    );
  };

  it("названия категорий есть во всех трёх языках", () => {
    for (const [language, dictionary] of Object.entries(locales)) {
      for (const category of ROLE_CATEGORIES) {
        const label = dictionary.sidebar?.role?.category?.[category];
        expect(typeof label, `${language}: ${category}`).toBe("string");
        expect(label.length, `${language}: ${category}`).toBeGreaterThan(0);
      }
    }
  });

  it("наборы ключей у трёх языков совпадают, иначе на экран попадёт сам ключ", () => {
    const reference = paths(ru.sidebar).sort();

    expect(paths(uk.sidebar).sort()).toEqual(reference);
    expect(paths(en.sidebar).sort()).toEqual(reference);
  });
});
