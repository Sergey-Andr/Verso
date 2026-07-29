/** @type {import("next-sitemap").IConfig} */
import path from "node:path";
import { readFile } from "node:fs/promises";

const weather = encodeURIComponent("погода");

const config = {
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SERVER_URL ??
    "https://esverso.com",
  generateRobotsTxt: true,
  autoLastmod: false,

  additionalPaths: async () => {
    const filePath = path.join(process.cwd(), "public", "cities.json");
    const { cities } = JSON.parse(await readFile(filePath, "utf-8"));

    return cities.map(({ name, lat, lon }) => ({
      loc: `/${weather}/${encodeURIComponent(name)}/${lat}/${lon}`,
    }));
  },
};

export default config;
