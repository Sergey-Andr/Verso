import { describe, expect, it } from "vitest";
import { soundSimilarity } from "./sound";

const FROM_CALIBRATION: [string, string, number][] = [
  ["Odesa", "Одеса", 1.0],
  ["Odesa", "Острава", 0.267857],
  ["Odesa", "Острів", 0.208333],
  ["Plateliai", "Швенчіонис", 0.05],
  ["Vienna", "Вайомінг", 0.4375],
  ["Warsaw", "Уорсо", 0.733333],
  ["Warsaw", "Варшава", 0.589286],
  ["Brussels", "Браселтон", 0.611111],
  ["Brussels", "Брюссель", 0.828571],
  ["Šiauliai", "Шяуляй", 0.875],
  ["Łętownia", "Летунівка", 0.688889],
  ["Băița", "Бейца", 0.55],
  ["Wallasey", "Воласі", 0.833333],
  ["East Ham", "Східний Гем", 0.425],
  ["Green Lake", "Зелена Лагуна", 0.416667],
  ["Berlin", "Папілє", 0.333333],
  ["Gönc", "Гйонц", 0.9],
  ["Jieznas", "Єзнас", 1.0],
  ["Kyiv", "Київ", 1.0],
  ["Klaipėda", "Клайпеда", 1.0],
  ["Zugdidi", "Зугдіді", 1.0],
  ["Tbilisi", "Тбілісі", 1.0],
];

describe("soundSimilarity", () => {
  it.each(FROM_CALIBRATION)(
    "%s → %s даёт то же, что мерка, на которой подбирался порог",
    (source, answer, expected) => {
      expect(soundSimilarity(source, answer)).toBeCloseTo(expected, 5);
    },
  );
});
