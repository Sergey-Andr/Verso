import { describe, expect, it, vi } from "vitest";
import { parseLines } from "./prompt";
import { translateNames } from "./translateNames";
import { translateRegions } from "./translateRegions";
import { labelPlaces, type LabelDeps } from "./labels";
import { nameStore } from "./store";
import type { AskModel, ChatMessage, PlaceInput, Reference } from "./types";

const reference: Reference = {
  examples: {},
  regionExamples: {
    LT: [
      ["Alytus", "Алітуський повіт", "Алитусский уезд"],
      ["Kaunas", "Каунаський повіт", "Каунасский уезд"],
    ],
  },
  famous: { uk: { варшава: "Warsaw|PL", одеса: "Odesa|UA" }, ru: {} },
  namesakes: { warsaw: ["PL"], odesa: ["UA"] },
};

const usage = { prompt: 10, completion: 2 };
const scripted = (answers: ((m: ChatMessage[]) => string)[]) => {
  let call = 0;
  return vi.fn(async (messages: ChatMessage[]) => ({ text: answers[call++](messages), usage })) as unknown as AskModel & ReturnType<typeof vi.fn>;
};

const place = (over: Partial<PlaceInput>): PlaceInput => ({ key: over.name ?? "k", name: "X", countryCode: "LT", ...over });

describe("parseLines", () => {
  it("понимает строки, одну строку через точку с запятой и эхо входного формата", () => {
    expect([...parseLines("0=Утена\n1: Укмерге.")]).toEqual([[0, "Утена"], [1, "Укмерге"]]);
    expect([...parseLines("0=Колорадо; 1=Айдахо;")]).toEqual([[0, "Колорадо"], [1, "Айдахо"]]);
    expect([...parseLines("0|Łódź Voivodeship → Лодзинське воєводство\n1|Бремен")]).toEqual([
      [0, "Лодзинське воєводство"],
      [1, "Бремен"],
    ]);
  });
});

describe("translateNames", () => {
  it("обычные места идут одной пачкой, тёзка знаменитого города — своим запросом", async () => {
    const ask = scripted([
      (m) => (m[0].content.startsWith("Name one place") ? "Ворсо" : "0=Утена\n1=Укмерге"),
      (m) => (m[0].content.startsWith("Name one place") ? "Ворсо" : "0=Утена\n1=Укмерге"),
    ]);
    const { names } = await translateNames(
      [place({ name: "Utena" }), place({ name: "Warsaw", countryCode: "US" }), place({ name: "Ukmergė" })],
      "uk",
      reference,
      ask,
    );
    expect(names).toEqual(["Утена", "Ворсо", "Укмерге"]);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("повторяет одной пачкой только отклонённые и не принимает чужой город", async () => {
    const ask = scripted([
      () => "0=Утена\n1=Plateliai\n2=Укмерге",
      (m) => {
        expect(m[1].content).toContain("0|Plateliai");
        expect(m[1].content).not.toContain("Utena");
        return "0=Плателяй";
      },
    ]);
    const { names, usage: spent } = await translateNames(
      [place({ name: "Utena" }), place({ name: "Plateliai" }), place({ name: "Ukmergė" })],
      "uk",
      reference,
      ask,
    );
    expect(names).toEqual(["Утена", "Плателяй", "Укмерге"]);
    expect(spent).toEqual({ prompt: 20, completion: 4 });
  });

  it("тёзка, названный знаменитым городом, переспрашивается в своём разговоре", async () => {
    const ask = scripted([
      () => "Варшава",
      (m) => {
        expect(m).toHaveLength(4);
        expect(m[3].content).toMatch(/Warsaw, PL/);
        return "Ворсо";
      },
    ]);
    const { names } = await translateNames([place({ name: "Warsaw", countryCode: "US" })], "uk", reference, ask);
    expect(names).toEqual(["Ворсо"]);
  });

  it("литовская Odesa остаётся «Одеса», если повтор не дал годного ответа", async () => {
    const ask = scripted([() => "Одеса", () => "Тракай"]);
    const { names } = await translateNames([place({ name: "Odesa" })], "uk", reference, ask);
    expect(names).toEqual(["Одеса"]);
  });
});

describe("translateRegions", () => {
  it("область, названную как город, переспрашивает с родовым словом страны", async () => {
    const ask = scripted([
      () => "0=Вільнюс",
      (m) => {
        expect(m[1].content).toContain("повіт");
        return "0=Вільнюський повіт";
      },
    ]);
    const { names } = await translateRegions([{ id: 864485, name: "Vilnius", countryCode: "LT" }], "uk", reference, ask);
    expect(names).toEqual(["Вільнюський повіт"]);
  });

  it("неисправимый ответ оставляет область непереведённой", async () => {
    const ask = scripted([() => "0=Вільнюс", () => "0=Вільнюс"]);
    const { names } = await translateRegions([{ id: 1, name: "Vilnius", countryCode: "LT" }], "uk", reference, ask);
    expect(names).toEqual([null]);
  });
});

describe("labelPlaces", () => {
  const depsWith = (ask: AskModel, store = nameStore(null)) => {
    const deferred: (() => Promise<unknown>)[] = [];
    const deps: LabelDeps = {
      ask,
      reference,
      store,
      defer: (work) => void deferred.push(work),
      complete: async (p) => p,
    };
    return { deps, flush: () => Promise.all(deferred.splice(0).map((w) => w())) };
  };

  it("переводит название и область, второй раз отвечает из кеша без модели", async () => {
    const ask = scripted([
      (m) => (m[0].content.includes("regions") ? "0=Вільнюський повіт" : "0=Плателяй"),
      (m) => (m[0].content.includes("regions") ? "0=Вільнюський повіт" : "0=Плателяй"),
    ]);
    const { deps, flush } = depsWith(ask);
    const plateliai = place({ key: "g595726", name: "Plateliai", geonameId: 595726, admin: "Vilnius", adminId: 864485 });

    expect(await labelPlaces([plateliai], "uk", deps)).toEqual({
      names: { g595726: "Плателяй" },
      regions: { 864485: "Вільнюський повіт" },
    });
    await flush();
    expect(ask).toHaveBeenCalledTimes(2);

    expect(await labelPlaces([plateliai], "uk", deps)).toEqual({
      names: { g595726: "Плателяй" },
      regions: { 864485: "Вільнюський повіт" },
    });
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("переведённое уже название и область модель не зовут", async () => {
    const ask = scripted([]);
    const { deps } = depsWith(ask);
    const out = await labelPlaces(
      [place({ name: "Одеса", geonameId: 698740, admin: "Одеська область", adminId: 698738 })],
      "uk",
      deps,
    );
    expect(out).toEqual({ names: {}, regions: {} });
    expect(ask).not.toHaveBeenCalled();
  });

  it("область из примеров справочника берёт без модели", async () => {
    const ask = scripted([]);
    const { deps } = depsWith(ask);
    const out = await labelPlaces(
      [place({ name: "Алітус", admin: "Alytus", adminId: 864389 })],
      "uk",
      deps,
    );
    expect(out.regions).toEqual({ 864389: "Алітуський повіт" });
    expect(ask).not.toHaveBeenCalled();
  });

  it("сбой модели не кешируется и не роняет ответ", async () => {
    const ask = vi.fn(async () => {
      throw new Error("timeout");
    }) as unknown as AskModel;
    const store = nameStore(null);
    const { deps, flush } = depsWith(ask, store);
    const out = await labelPlaces([place({ name: "Plateliai", geonameId: 595726 })], "uk", deps);
    await flush();
    expect(out.names).toEqual({});
    expect((await store.read("uk", [595726])).size).toBe(0);
  });
});
