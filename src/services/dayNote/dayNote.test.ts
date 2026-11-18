import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DailyWeatherForecastData,
  WeatherForecastData,
} from "@/types/forecast";
import { buildDayFacts } from "@/services/dayNote/facts";
import {
  buildDayNotePrompt,
  parseDayNoteMessages,
} from "@/services/dayNote/prompt";
import { getDayNote, resetDayNoteState, slotOf } from "@/services/dayNote/note";

const hours = (fn: (h: number) => number) =>
  Array.from({ length: 24 }, (_, h) => fn(h));

const klaipeda = (date: string): DailyWeatherForecastData =>
  ({
    date,
    lat: 55.71,
    lon: 21.13,
    utcOffsetSeconds: 7200,
    temperature: hours((h) => (h < 10 ? 2 : h < 20 ? 4 : 8)),
    feelsLike: hours((h) => (h < 10 ? -2 : h < 20 ? -1 : 4)),
    windSpeed: hours((h) => (h < 12 ? 15 : 27)),
    windGusts: hours((h) => (h < 12 ? 25 : 47)),
    hourlyWeatherCode: hours((h) => (h >= 15 && h <= 18 ? 53 : 3)),
    isDay: hours((h) => (h >= 8 && h < 16 ? 1 : 0)),
  }) as unknown as DailyWeatherForecastData;

describe("buildDayFacts", () => {
  it("describes only what is left of the day, with feel, rain hours and gusts", () => {
    const facts = buildDayFacts(
      klaipeda("2026-11-18"),
      11,
      klaipeda("2026-11-19"),
    );
    expect(facts).toContain("Середина ноября.");
    expect(facts).toContain("Сейчас 11:00.");
    expect(facts).toContain("До вечера от +4 до +8, ощущается от −1 до +4.");
    expect(facts).toContain("Небольшой дождь с 15:00 до 19:00.");
    expect(facts).toContain("Ветер сильный, до 27 км/ч, порывы до 47 км/ч.");
    expect(facts).not.toContain("Без осадков");
  });

  it("says nothing after the evening, when today's advice is already late", () => {
    expect(buildDayFacts(klaipeda("2026-11-18"), 21)).toBeNull();
  });
});

describe("prompt and parsing", () => {
  it("keeps the approved task and only changes the language sentence", () => {
    const prompt = buildDayNotePrompt("ФАКТЫ", "uk");
    expect(prompt).toContain("Пиши на украинском.");
    expect(prompt).toContain("ФАКТЫ");
    expect(prompt).toContain("Без приветствий, имён, смайлов и чисел.");
    expect(prompt).toContain("не длиннее 80 знаков");
  });

  it("takes numbered lines and drops the ones that broke the no-numbers rule", () => {
    const text =
      "1. Возьми капюшон, зонт вывернет.\nвступление\n2) Морось до 19:00.\n3. Вечером сыро.";
    expect(parseDayNoteMessages(text)).toEqual([
      "Возьми капюшон, зонт вывернет.",
      "Вечером сыро.",
    ]);
  });
});

describe("getDayNote", () => {
  const forecast: WeatherForecastData = {
    "2026-11-18": klaipeda("2026-11-18"),
    "2026-11-19": klaipeda("2026-11-19"),
  };
  const reply = {
    stop_reason: "end_turn",
    content: [{ type: "text", text: "1. Первая.\n2. Вторая.\n3. Третья." }],
  };

  beforeEach(() => {
    resetDayNoteState();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-18T09:00:00Z"));
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("asks the model once per city, slot and language and answers from memory after", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(reply)));
    vi.stubGlobal("fetch", fetchMock);
    const input = { lat: 55.71, lon: 21.13, lang: "ru" as const, forecast };
    const [a, b] = await Promise.all([getDayNote(input), getDayNote(input)]);
    const c = await getDayNote(input);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(["Первая.", "Вторая.", "Третья."]).toContain(a);
    expect(b).toBe(a);
    expect(c).toBe(a);
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string,
    );
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.messages[0].content).toContain("Сейчас 11:00.");
  });

  it("returns nothing without a key, so the old phrase stays", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(
      await getDayNote({ lat: 1, lon: 1, lang: "ru", forecast }),
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops asking the model once the hourly budget is spent", async () => {
    vi.stubEnv("DAY_NOTE_MAX_PER_HOUR", "1");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(reply)));
    vi.stubGlobal("fetch", fetchMock);
    await getDayNote({ lat: 55.71, lon: 21.13, lang: "ru", forecast });
    expect(
      await getDayNote({ lat: 55.71, lon: 21.13, lang: "uk", forecast }),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("treats a refusal or an error status as no note", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ ...reply, stop_reason: "refusal" })),
      ),
    );
    expect(
      await getDayNote({ lat: 55.71, lon: 21.13, lang: "ru", forecast }),
    ).toBeNull();
  });

  it("has no slot at night", () => {
    expect(slotOf(3)).toBeNull();
    expect(slotOf(21)).toBeNull();
    expect(slotOf(9)).toBe("morning");
    expect(slotOf(13)).toBe("day");
    expect(slotOf(18)).toBe("evening");
  });
});
