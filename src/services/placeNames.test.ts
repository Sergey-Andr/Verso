import { afterEach, describe, expect, it, vi } from "vitest";
import { localizePlace, pickPlace } from "./placeNames";

const ODESA_LT = {
  id: 11300817,
  name: "Odesa",
  latitude: 54.50491,
  longitude: 24.82078,
  feature_code: "PPL",
};

const KLAIPEDA = {
  id: 598098,
  name: "Klaipėda",
  latitude: 55.71722,
  longitude: 21.1175,
  feature_code: "PPLA",
};

const KLAIPEDA_AIRPORT = {
  id: 598097,
  name: "Klaipėda Airport",
  latitude: 55.7167,
  longitude: 21.1,
  feature_code: "AIRP",
};

const respond = (body: unknown, ok = true) =>
  Promise.resolve({ ok, status: ok ? 200 : 503, json: async () => body });

const stubFetch = (route: (url: URL) => unknown) => {
  const fetchMock = vi.fn((input: string) => {
    const body = route(new URL(input));
    return body === "fail" ? respond(null, false) : respond(body);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

describe("место по названию и координатам", () => {
  it("берётся ближайшее в тридцати километрах, населённый пункт важнее аэропорта", () => {
    expect(pickPlace([KLAIPEDA_AIRPORT, KLAIPEDA], 55.7068, 21.1391)).toEqual({
      id: 598098,
      name: "Klaipėda",
    });
  });

  it("одноимённое место дальше тридцати километров чужое", () => {
    expect(pickPlace([ODESA_LT], 46.48572, 30.74383)).toBeNull();
  });
});

describe("название на языке интерфейса", () => {
  it("по номеру места спрашивает геокодер на нужном языке", async () => {
    const fetchMock = stubFetch((url) => ({
      id: 703448,
      name: url.searchParams.get("language") === "ru" ? "Киев" : "Київ",
    }));

    expect(
      await localizePlace({ id: 703448, label: "Київ", lat: 50.45, lon: 30.52 }, "ru"),
    ).toEqual({ id: 703448, name: "Киев" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/v1/get?id=703448&language=ru");
  });

  it("названия на языке интерфейса нет — остаётся исходное, а не похожий город", async () => {
    stubFetch(() => ODESA_LT);

    expect(
      await localizePlace({ id: 11300817, label: "Odesa", lat: 54.5, lon: 24.82 }, "uk"),
    ).toEqual({ id: 11300817, name: "Odesa" });
  });

  it("без номера место находится по названию у своих координат, затем берётся имя по номеру", async () => {
    const fetchMock = stubFetch((url) => {
      if (url.pathname.endsWith("/search")) {
        return url.searchParams.get("language") === "uk"
          ? { results: [] }
          : { results: [{ id: 703448, name: "Киев", latitude: 50.45, longitude: 30.52, feature_code: "PPLC" }] };
      }
      return { id: 703448, name: "Київ" };
    });

    expect(
      await localizePlace({ label: "Киев", lat: 50.4501, lon: 30.5234, labelLang: "ru" }, "uk"),
    ).toEqual({ id: 703448, name: "Київ" });
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls[0]).toContain("language=ru");
    expect(urls[1]).toContain("/v1/get?id=703448&language=uk");
  });

  it("старая подпись чужого города у этих координат ничего не находит", async () => {
    stubFetch(() => ({
      results: [{ id: 3068799, name: "Острава", latitude: 49.83, longitude: 18.28, feature_code: "PPLA" }],
    }));

    expect(
      await localizePlace({ label: "Острава", lat: 54.50491, lon: 24.82078 }, "uk"),
    ).toBeNull();
  });

  it("отказ геокодера — ошибка, а не «места нет», чтобы повторить позже", async () => {
    stubFetch(() => "fail");

    await expect(
      localizePlace({ id: 703448, label: "Київ", lat: 50.45, lon: 30.52 }, "ru"),
    ).rejects.toThrow("geocoder 503");
  });
});
