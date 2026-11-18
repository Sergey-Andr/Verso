export type DayNoteLang = "ru" | "uk" | "en";

export const DAY_NOTE_LIMIT = 80;

const LANGUAGE: Record<DayNoteLang, string> = {
  ru: "на русском",
  uk: "на украинском",
  en: "на английском",
};

const TEMPLATE = `Вот прогноз погоды на сегодня для одного города, как его показывает погодное приложение:

{{FORECAST}}

Напиши пятнадцать коротких сообщений, какие человек отправил бы другу или кому-то из семьи, кто живёт в том же городе, о том, что эта погода значит для них сегодня. Каждое сообщение должно подходить любому человеку в этом городе. Без приветствий, имён, смайлов и чисел. Каждое сообщение не длиннее {{LIMIT}} знаков. Пиши {{LANGUAGE}}. Выведи только нумерованный список сообщений.`;

export const buildDayNotePrompt = (facts: string, lang: DayNoteLang) =>
  TEMPLATE.replace("{{FORECAST}}", facts)
    .replace("{{LIMIT}}", String(DAY_NOTE_LIMIT))
    .replace("{{LANGUAGE}}", LANGUAGE[lang]);

const HAS_DIGIT = /\d/;

export const parseDayNoteMessages = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.match(/^\s*\d+[.)]\s*(.+?)\s*$/)?.[1] ?? null)
    .filter((line): line is string => !!line)
    .filter((line) => !HAS_DIGIT.test(line))
    .filter((line) => line.length <= DAY_NOTE_LIMIT + 20);
