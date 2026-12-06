import { describe, expect, it } from "vitest";
import { checkAnswer, checkRegion, famousElsewhere, fixTwins, regionGenericWord } from "./checks";
import type { PlaceInput, Reference } from "./types";

const reference: Reference = {
  examples: {},
  regionExamples: {
    LT: [
      ["Alytus", "Алітуський повіт", "Алитусский уезд"],
      ["Kaunas", "Каунаський повіт", "Каунасский уезд"],
      ["Klaipėda County", "Клайпедський повіт", "Клайпедский уезд"],
    ],
    US: [["Arkansas", "Арканзас", "Арканзас"], ["Delaware", "Делавер", "Делавэр"]],
  },
  namesakes: {},
  famous: {
    uk: { варшава: "Warsaw|PL", одеса: "Odesa|UA", київ: "Kyiv|UA" },
    ru: { варшава: "Warsaw|PL" },
  },
};

const place = (over: Partial<PlaceInput>): PlaceInput => ({
  key: "k",
  name: "Odesa",
  lat: 54.50491,
  lon: 24.82078,
  countryCode: "LT",
  country: "Литва",
  admin: "Вільнюський повіт",
  ...over,
});

describe("checkAnswer", () => {
  it("принимает передачу самого места", () => {
    expect(checkAnswer("Шяуляй", place({ name: "Šiauliai" }), "uk", reference)).toBeNull();
  });

  it("отклоняет латиницу внутри кириллицы", () => {
    expect(checkAnswer("Шакiai", place({ name: "Šakiai" }), "uk", reference)).toMatch(/Latin/);
  });

  it("отклоняет буквы чужого алфавита", () => {
    expect(checkAnswer("Искър", place({ name: "Iskar", countryCode: "BG" }), "uk", reference)).toMatch(
      /Ukrainian alphabet/,
    );
    expect(checkAnswer("Київ", place({ name: "Kyiv", countryCode: "UA" }), "ru", reference)).toMatch(
      /Russian alphabet/,
    );
  });

  it("отклоняет имя другого места, которое не звучит как исходное", () => {
    expect(checkAnswer("Острава", place({}), "uk", reference)).toMatch(/does not sound like/);
    expect(
      checkAnswer("Зелена Лагуна", place({ name: "Green Lake", countryCode: "US" }), "uk", reference),
    ).toMatch(/does not sound like/);
  });

  it("отклоняет добавленные к названию слова", () => {
    expect(checkAnswer("Ґміна Чермін", place({ name: "Czermin", countryCode: "PL" }), "uk", reference)).toMatch(
      /adds words/,
    );
    expect(checkAnswer("Рона-де-Сус", place({ name: "Rona de Sus", countryCode: "RO" }), "uk", reference)).toBeNull();
    expect(checkAnswer("Нью-Йорк", place({ name: "New York City", countryCode: "US" }), "uk", reference)).toBeNull();
  });

  it("на первой попытке отправляет назад имя знаменитого города другой страны", () => {
    const warsaw = place({ name: "Warsaw", countryCode: "US", admin: "Indiana" });
    expect(checkAnswer("Варшава", warsaw, "uk", reference)).toMatch(/Warsaw, PL/);
    expect(checkAnswer("Варшава", warsaw, "uk", reference, false)).toBeNull();
  });

  it("свой знаменитый город не считает чужим", () => {
    expect(checkAnswer("Київ", place({ name: "Kyiv", countryCode: "UA" }), "uk", reference)).toBeNull();
  });

  it("без кода страны знаменитость не проверяет", () => {
    expect(famousElsewhere("Одеса", place({ countryCode: undefined }), "uk", reference)).toBeNull();
  });
});

describe("fixTwins", () => {
  it("заменяет латинские двойники в кириллическом ответе", () => {
    expect(fixTwins("Валенi", "uk")).toBe("Валені");
    expect(fixTwins("Папілė", "uk")).toBe("Папіле");
    expect(fixTwins("Валенi", "ru")).toBe("Валени");
  });

  it("целиком латинский ответ не трогает", () => {
    expect(fixTwins("Papilė", "uk")).toBe("Papilė");
  });
});

describe("checkRegion", () => {
  const vilnius = { id: 864485, name: "Vilnius", countryCode: "LT" };

  it("находит родовое слово областей страны по её примерам", () => {
    expect(regionGenericWord("LT", "uk", reference)).toBe("повіт");
    expect(regionGenericWord("LT", "ru", reference)).toBe("уезд");
    expect(regionGenericWord("US", "uk", reference)).toBeNull();
  });

  it("отклоняет область, переведённую как её город-центр", () => {
    expect(checkRegion("Вільнюс", vilnius, "uk", reference)).toMatch(/city, not a region/);
    expect(checkRegion("Вільнюський повіт", vilnius, "uk", reference)).toBeNull();
  });

  it("у страны без общего слова принимает голое название", () => {
    expect(checkRegion("Техас", { id: 1, name: "Texas", countryCode: "US" }, "uk", reference)).toBeNull();
  });

  it("отклоняет латиницу и чужой алфавит", () => {
    expect(checkRegion("Vilniaus повіт", vilnius, "uk", reference)).toMatch(/Latin/);
    expect(checkRegion("Вильнюсский уезд", vilnius, "ru", reference)).toBeNull();
    expect(checkRegion("Вільнюський уезд", vilnius, "ru", reference)).toMatch(/alphabet/);
  });
});
