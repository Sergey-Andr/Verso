import { describe, expect, it } from "vitest";
import {
  dateKeyAt,
  isWarmSeason,
  roundTemperature,
  shownTemperature,
  temperatureRounding,
} from "@/utils/displayTemperature";

describe("тёплое полугодие Европы — апрель–сентябрь", () => {
  it("31 марта ещё вниз, 1 апреля уже вверх", () => {
    expect(temperatureRounding("2026-03-31")).toBe("down");
    expect(temperatureRounding("2026-04-01")).toBe("up");
  });

  it("30 сентября ещё вверх, 1 октября уже вниз", () => {
    expect(temperatureRounding("2026-09-30")).toBe("up");
    expect(temperatureRounding("2026-10-01")).toBe("down");
  });

  it("холодное полугодие переходит через Новый год", () => {
    expect(isWarmSeason("2026-12-31")).toBe(false);
    expect(isWarmSeason("2027-01-01")).toBe(false);
    expect(isWarmSeason("2026-07-15")).toBe(true);
  });
});

describe("показанное число", () => {
  it("летом 21,1 становится 22, зимой −0,2 становится −1", () => {
    expect(shownTemperature(21.1, "2026-07-15")).toBe(22);
    expect(shownTemperature(-0.2, "2026-01-15")).toBe(-1);
  });

  it("никогда не показывает минус ноль", () => {
    expect(Object.is(roundTemperature(-0.4, "up"), 0)).toBe(true);
  });

  it("дата берётся в городе, а не по UTC", () => {
    const lateEvening = new Date(Date.UTC(2026, 2, 31, 22, 30));
    expect(dateKeyAt(lateEvening, 3 * 3600)).toBe("2026-04-01");
    expect(dateKeyAt(lateEvening, null)).toBe("2026-03-31");
  });
});
