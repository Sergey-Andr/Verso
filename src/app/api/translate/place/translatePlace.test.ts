import { describe, expect, it, vi } from "vitest";
import { translatePlace } from "./translatePlace";
import type { ChatMessage, PlaceInput, Reference } from "./types";

const reference: Reference = {
  examples: { LT: [["Šiauliai", "Шяуляй", "Шяуляй"]] },
  famous: {
    uk: { варшава: "Warsaw|PL", одеса: "Odesa|UA", брюссель: "Brussels|BE" },
    ru: {},
  },
};

const reply = (name: string) => JSON.stringify({ items: [{ id: "0", name }] });

const modelSaying = (...names: string[]) => {
  const calls: ChatMessage[][] = [];
  const ask = vi.fn(async (messages: ChatMessage[]) => {
    calls.push(messages);
    return reply(names[calls.length - 1] ?? "");
  });
  return { ask, calls };
};

const place = (over: Partial<PlaceInput>): PlaceInput => ({
  key: "k",
  name: "Odesa",
  lat: 54.50491,
  lon: 24.82078,
  countryCode: "LT",
  featureCode: "PPL",
  ...over,
});

describe("translatePlace", () => {
  it("верный первый ответ принимает без повтора", async () => {
    const { ask } = modelSaying("Шяуляй");
    expect(await translatePlace(place({ name: "Šiauliai" }), "uk", reference, ask)).toEqual({
      kind: "accepted",
      name: "Шяуляй",
    });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("в запросе есть примеры страны и само место", async () => {
    const { ask, calls } = modelSaying("Шяуляй");
    await translatePlace(place({ name: "Šiauliai", pointIsPlace: true }), "uk", reference, ask);
    const user = calls[0][1].content;
    expect(user).toContain("Šiauliai → Шяуляй");
    expect(user).toContain('"lat":54.5049');
  });

  it("точку, которая не является местом, модели не отдаёт", async () => {
    const { ask, calls } = modelSaying("Шяуляй");
    await translatePlace(
      place({ name: "Šiauliai", lat: 55.93349123, lon: 23.31412345, pointIsPlace: false }),
      "uk",
      reference,
      ask,
    );
    expect(calls[0][1].content).not.toContain("55.93");
    expect(calls[0][1].content).not.toContain('"lat"');
  });

  it("при латинице повторяет с причиной и берёт исправленный ответ", async () => {
    const { ask, calls } = modelSaying("Шакiai", "Шакяй");
    expect(await translatePlace(place({ name: "Šakiai" }), "uk", reference, ask)).toEqual({
      kind: "retried",
      name: "Шакяй",
    });
    expect(calls[1].at(-1)?.content).toMatch(/^Rejected: .*Latin/);
  });

  it("Odesa в Литве: повтор меняет одну букву — остаётся первый ответ", async () => {
    const { ask } = modelSaying("Одеса", "Одеща");
    expect(await translatePlace(place({}), "uk", reference, ask)).toEqual({
      kind: "kept-first",
      name: "Одеса",
    });
  });

  it("знаменитый город другой страны заменяется местной передачей", async () => {
    const { ask } = modelSaying("Варшава", "Уорсо");
    expect(
      await translatePlace(place({ name: "Warsaw", countryCode: "US" }), "uk", reference, ask),
    ).toEqual({ kind: "retried", name: "Уорсо" });
  });

  it("если повтор звучит хуже, остаётся исходное название", async () => {
    const { ask } = modelSaying("Брюссель", "Браселтон");
    expect(
      (await translatePlace(place({ name: "Brussels", countryCode: "US" }), "uk", reference, ask)).kind,
    ).toBe("source");
  });

  it("если и повтор не прошёл проверки, остаётся исходное название", async () => {
    const { ask } = modelSaying("Острава", "Острів");
    expect((await translatePlace(place({}), "uk", reference, ask)).kind).toBe("source");
  });
});
