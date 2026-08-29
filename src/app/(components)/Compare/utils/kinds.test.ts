import { describe, expect, it } from "vitest";
import { KINDS } from "@/app/(components)/Compare/utils/kinds";

const LANGUAGES = ["ru", "uk", "en"] as const;

describe("записи по видам", () => {
  it("номер вида и имя мысли внутри вида не повторяются", () => {
    const ids = KINDS.map((kind) => kind.id);
    expect(new Set(ids).size, `номера видов: ${ids.join(", ")}`).toBe(
      ids.length,
    );

    for (const kind of KINDS) {
      const names = kind.answers.map((answer) => answer.id);
      expect(new Set(names).size, `вид ${kind.id}: ${names.join(", ")}`).toBe(
        names.length,
      );
    }
  });

  it("у мысли есть условие и две формулировки на трёх языках", () => {
    for (const kind of KINDS) {
      for (const answer of kind.answers) {
        const label = `${kind.id}.${answer.id}`;

        expect(answer.when.length, `${label}: пустое условие`).toBeGreaterThan(
          0,
        );
        expect(answer.thought.trim(), `${label}: пустая мысль`).not.toBe("");
        expect(answer.texts.length, label).toBeGreaterThanOrEqual(2);

        for (const text of answer.texts) {
          for (const language of LANGUAGES) {
            expect(text[language].trim(), `${label} ${language}`).not.toBe("");
          }
        }
      }
    }
  });

  it("условие мысли не пустое ни одним элементом", () => {
    for (const kind of KINDS) {
      for (const answer of kind.answers) {
        for (const [index, condition] of answer.when.entries()) {
          const filled =
            (condition.seasons?.length ?? 0) +
            (condition.sideModes?.length ?? 0) +
            (condition.needsSide?.length ?? 0);

          expect(filled, `${kind.id}.${answer.id} when[${index}]`).toBeGreaterThan(
            0,
          );
        }
      }
    }
  });

  it("в записи по виду нет подстановок: она не знает ни города, ни числа", () => {
    for (const kind of KINDS) {
      for (const answer of kind.answers) {
        for (const text of answer.texts) {
          for (const language of LANGUAGES) {
            expect(
              /\{\w+\}/.test(text[language]),
              `${kind.id}.${answer.id} ${language}: ${text[language]}`,
            ).toBe(false);
          }
        }
      }
    }
  });

  it("формулировки одной мысли различаются на каждом языке", () => {
    for (const kind of KINDS) {
      for (const answer of kind.answers) {
        for (const language of LANGUAGES) {
          const written = answer.texts.map((text) => text[language]);

          expect(
            new Set(written).size,
            `${kind.id}.${answer.id} ${language}`,
          ).toBe(written.length);
        }
      }
    }
  });

  it("одни и те же слова не стоят в двух формулировках одного вида", () => {
    for (const kind of KINDS) {
      for (const language of LANGUAGES) {
        const written = kind.answers.flatMap((answer) =>
          answer.texts.map((text) => text[language]),
        );

        expect(new Set(written).size, `вид ${kind.id} ${language}`).toBe(
          written.length,
        );
      }
    }
  });
});
