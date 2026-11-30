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

const cityPath = (lang, name, lat, lon) =>
  `/${lang}/${encodeURIComponent(WEATHER_SEGMENT[lang])}/${encodeURIComponent(
    name,
  )}/${lat}/${lon}`;

const config = {
  siteUrl,
  generateRobotsTxt: true,
  autoLastmod: false,
  exclude: ["/policy"],

  additionalPaths: async () => {
    const filePath = path.join(process.cwd(), "public", "cities.json");
    const { cities } = JSON.parse(await readFile(filePath, "utf-8"));

    return cities.flatMap(({ name, lat, lon }) =>
      LANGUAGES.map((lang) => ({
        loc: cityPath(lang, name, lat, lon),
        alternateRefs: [
          ...LANGUAGES.map((code) => ({
            href: `${siteUrl}${cityPath(code, name, lat, lon)}`,
            hreflang: code,
          })),
          {
            href: `${siteUrl}${cityPath(DEFAULT_LANGUAGE, name, lat, lon)}`,
            hreflang: "x-default",
          },
        ],
      })),
    );
  },
};

export default config;
