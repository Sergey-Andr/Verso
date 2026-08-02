import { describe, expect, it } from "vitest";
import { needsLLM } from "@/utils/needsLLM";

describe("needsLLM", () => {
  it("пустое и бессловесное не отправляется в LLM", () => {
    expect(needsLLM("", "uk")).toBe(false);
    expect(needsLLM("   ", "uk")).toBe(false);
    expect(needsLLM("50.45, 30.52", "uk")).toBe(false);
    expect(needsLLM("12-14", "ru")).toBe(false);
  });

  it("латиница переводится всегда", () => {
    expect(needsLLM("Kyiv", "uk")).toBe(true);
    expect(needsLLM("Kyiv", "ru")).toBe(true);
    expect(needsLLM("Київ (Kyiv)", "uk")).toBe(true);
  });

  it("нелатинское и некириллическое письмо тоже уходит в LLM", () => {
    expect(needsLLM("東京", "uk")).toBe(true);
    expect(needsLLM("Αθήνα", "ru")).toBe(true);
  });

  it("название на языке интерфейса не переводится", () => {
    expect(needsLLM("Київ", "uk")).toBe(false);
    expect(needsLLM("Москва", "ru")).toBe(false);
  });

  it("украинские буквы при русском интерфейсе и наоборот требуют перевода", () => {
    expect(needsLLM("Київ", "ru")).toBe(true);
    expect(needsLLM("Ірпінь", "ru")).toBe(true);
    expect(needsLLM("Ёлкино", "uk")).toBe(true);
    expect(needsLLM("Мыс Доброй Надежды", "uk")).toBe(true);
  });

  it("кириллица без различающих букв проходит мимо LLM в обе стороны", () => {
    expect(needsLLM("Москва", "uk")).toBe(false);
    expect(needsLLM("Полтава", "ru")).toBe(false);
  });
});
