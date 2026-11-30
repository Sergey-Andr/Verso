import { describe, expect, it } from "vitest";
import {
  forgetMachineNames,
  type CookieStore,
  type KeyValueStore,
} from "./machineNames";

const memory = (initial: Record<string, string>) => {
  const data = new Map(Object.entries(initial));
  const store: KeyValueStore = {
    keys: () => [...data.keys()],
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
    remove: (key) => void data.delete(key),
  };
  return { data, store };
};

const jar = (initial: Record<string, unknown>) => {
  const data = new Map(
    Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]),
  );
  const cookies: CookieStore = {
    get: (name) => data.get(name) ?? null,
    set: (name, value) => void data.set(name, value),
  };
  return { data, cookies };
};

const ODESA_LT = { lat: 54.50491, lon: 24.82078 };

const batchCache = {
  "Odesa|Литва|Тракай": { city: "Острава", country: "Литва", admin: "Тракай", ts: 1 },
};

describe("машинные переводы названий у посетителя", () => {
  it("подпись, пришедшая от модели, возвращается к исходному названию места", () => {
    const { data, store } = memory({
      "ai_tr_v2:uk": JSON.stringify(batchCache),
      "my-cities": JSON.stringify([
        { cityLabel: "Острава", country: "Литва", ...ODESA_LT, role: { category: "places" } },
        { cityLabel: "Київ", country: "Україна", lat: 50.45, lon: 30.52 },
      ]),
      "requested-cities": JSON.stringify([{ city: "Острава", country: "Литва", ...ODESA_LT }]),
    });
    const { data: cookieData, cookies } = jar({
      "latest-city": { cityLabel: "Острава", country: "Литва", ...ODESA_LT },
    });

    const report = forgetMachineNames(store, cookies);

    expect(JSON.parse(cookieData.get("latest-city")!).cityLabel).toBe("Odesa");
    const saved = JSON.parse(data.get("my-cities")!);
    expect(saved[0]).toEqual({
      cityLabel: "Odesa",
      country: "Литва",
      ...ODESA_LT,
      role: { category: "places" },
    });
    expect(saved[1].cityLabel).toBe("Київ");
    expect(JSON.parse(data.get("requested-cities")!)[0].city).toBe("Odesa");
    expect(report.myCities).toEqual([`${ODESA_LT.lat},${ODESA_LT.lon}`]);
  });

  it("кеш переводов удаляется, второй проход ничего не трогает", () => {
    const { data, store } = memory({
      "ai_tr_v2:uk": JSON.stringify(batchCache),
      "ai_tr_single_v1:ru": JSON.stringify({ Kyiv: { v: "Киев", ts: 1 } }),
      timestamp: "\"24\"",
    });
    const { data: cookieData, cookies } = jar({
      "first-enter": { cityEn: "Kyiv", cityLabel: "Киев", lat: 50.45, lon: 30.52, country: "Украина" },
    });

    forgetMachineNames(store, cookies);
    expect([...data.keys()]).toEqual(["timestamp"]);
    expect(JSON.parse(cookieData.get("first-enter")!).cityLabel).toBe("Kyiv");

    const again = forgetMachineNames(store, cookies);
    expect(again.removedKeys).toEqual([]);
  });

  it("одноимённая подпись в другой стране не трогается", () => {
    const { data, store } = memory({
      "ai_tr_v2:uk": JSON.stringify(batchCache),
      "my-cities": JSON.stringify([
        { cityLabel: "Острава", country: "Чехія", lat: 49.83, lon: 18.28 },
      ]),
    });

    forgetMachineNames(store, jar({}).cookies);
    expect(JSON.parse(data.get("my-cities")!)[0].cityLabel).toBe("Острава");
  });

  it("испорченный кеш не ломает страницу", () => {
    const { data, store } = memory({ "ai_tr_v2:uk": "{not json" });
    expect(() => forgetMachineNames(store, jar({}).cookies)).not.toThrow();
    expect(data.has("ai_tr_v2:uk")).toBe(false);
  });
});
