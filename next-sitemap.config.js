/** @type {import("next-sitemap").IConfig} */
import path from "node:path";
import { readFile } from "node:fs/promises";

const LANGUAGES = ["uk", "ru", "en"];
const WEATHER_SEGMENT = { uk: "погода", ru: "погода", en: "weather" };
const DEFAULT_LANGUAGE = "uk";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.SERVER_URL ??
  "https://esverso.com";

const cityPath = (lang, name, id) =>
  `/${lang}/${encodeURIComponent(WEATHER_SEGMENT[lang])}/${encodeURIComponent(
    name,
  )}/${id}`;

const config = {
  siteUrl,
  generateRobotsTxt: true,
  autoLastmod: false,
  exclude: ["/policy"],

  additionalPaths: async () => {
    const filePath = path.join(process.cwd(), "public", "cities.json");
    const { cities } = JSON.parse(await readFile(filePath, "utf-8"));

    return cities.flatMap(({ name, nameRu, nameIntl, id }) => {
      const nameIn = { uk: name, ru: nameRu || name, en: nameIntl || name };
      return LANGUAGES.map((lang) => ({
        loc: cityPath(lang, nameIn[lang], id),
        alternateRefs: [
          ...LANGUAGES.map((code) => ({
            href: `${siteUrl}${cityPath(code, nameIn[code], id)}`,
            hreflang: code,
          })),
          {
            href: `${siteUrl}${cityPath(DEFAULT_LANGUAGE, nameIn[DEFAULT_LANGUAGE], id)}`,
            hreflang: "x-default",
          },
        ],
      }));
    });
  },
};

export default config;
