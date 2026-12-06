import { beforeEach, describe, expect, it, vi } from "vitest";

const translatePlaceNames = vi.fn();
const labels = (names: [string, string][]) => ({ names: new Map(names), regions: new Map() });

vi.mock("@/services/aiTranslate", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/aiTranslate")>()),
  translatePlaceNames: (...args: unknown[]) => translatePlaceNames(...args),
}));

const publish = vi.fn();

vi.mock("@/providers/WebSocketProvider", () => ({
  publish: (...args: unknown[]) => publish(...args),
}));

const { announceTranslatedCity, resolveTranslatedCity, translateCityInBackground } =
  await import("@/services/cityLabel");

const city = {
  city: "Kyiv",
  country: "Ukraine",
  admin: "Kyiv City",
  needTranslate: true,
  lat: 50.45,
  lon: 30.52,
};

beforeEach(() => {
  translatePlaceNames.mockReset();
  publish.mockReset();
});

describe("announceTranslatedCity", () => {
  it("сообщает новое название подписчикам и тихо меняет адрес", () => {
    const replaceState = vi.fn();
    vi.stubGlobal("window", { history: { replaceState } });

    announceTranslatedCity(
      { city: "Клайпеда", lat: 55.7068, lon: 21.13912 },
      "uk",
    );

    expect(publish).toHaveBeenCalledWith("cityLabel", "Клайпеда");
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState.mock.calls[0][2]).toContain(
      encodeURIComponent("Клайпеда"),
    );

    vi.unstubAllGlobals();
  });
});

describe("resolveTranslatedCity", () => {
  it("переведённый город не трогает и в сеть не ходит", async () => {
    const ready = { ...city, needTranslate: false };

    expect(await resolveTranslatedCity(ready, "uk")).toBe(ready);
    expect(translatePlaceNames).not.toHaveBeenCalled();
  });

  it("подставляет перевод и снимает пометку", async () => {
    translatePlaceNames.mockResolvedValue(labels([["Kyiv|Ukraine", "Київ"]]));

    const result = await resolveTranslatedCity(city, "uk");

    expect(result.city).toBe("Київ");
    expect(result.needTranslate).toBe(false);
    expect(result.lat).toBe(50.45);
  });

  it("запрос переводчика идёт без ограничения по времени", async () => {
    translatePlaceNames.mockResolvedValue(labels([]));

    await resolveTranslatedCity(city, "uk");

    expect(translatePlaceNames).toHaveBeenCalledWith(
      [expect.objectContaining({ name: "Kyiv", lat: 50.45, lon: 30.52, country: "Ukraine" })],
      "uk",
    );
  });

  it("отказ переводчика возвращает исходный город, а не ошибку", async () => {
    translatePlaceNames.mockRejectedValue(new Error("translate 500"));

    expect((await resolveTranslatedCity(city, "uk")).city).toBe("Kyiv");
  });
});

describe("translateCityInBackground", () => {
  it("не задерживает вызывающего: возвращает управление до ответа переводчика", () => {
    let release: (value: unknown) => void = () => {};
    translatePlaceNames.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );

    const onTranslated = vi.fn();
    translateCityInBackground(city, "uk", onTranslated);

    expect(onTranslated).not.toHaveBeenCalled();
    release(labels([]));
  });

  it("зовёт обратно, когда название изменилось", async () => {
    translatePlaceNames.mockResolvedValue(labels([["Kyiv|Ukraine", "Київ"]]));

    const onTranslated = vi.fn();
    translateCityInBackground(city, "uk", onTranslated);
    await vi.waitFor(() => expect(onTranslated).toHaveBeenCalledTimes(1));

    expect(onTranslated.mock.calls[0][0].city).toBe("Київ");
  });

  it("молчит, если переводить нечего или перевод совпал", async () => {
    const onTranslated = vi.fn();

    translateCityInBackground({ ...city, needTranslate: false }, "uk", onTranslated);
    expect(translatePlaceNames).not.toHaveBeenCalled();

    translatePlaceNames.mockResolvedValue(labels([["Kyiv|Ukraine", "Kyiv"]]));
    translateCityInBackground(city, "uk", onTranslated);
    await vi.waitFor(() => expect(translatePlaceNames).toHaveBeenCalled());

    expect(onTranslated).not.toHaveBeenCalled();
  });
});
