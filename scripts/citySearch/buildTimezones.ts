import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ZONEINFO = process.argv.find((a) => a.startsWith("--zoneinfo="))?.slice(11) ?? "/usr/share/zoneinfo";
const OUT = path.join("src", "app", "api", "cities", "search", "timezoneCountries.json");

const main = async () => {
  const zoneTab = await readFile(path.join(ZONEINFO, "zone.tab"), "utf8");
  const tzdata = await readFile(path.join(ZONEINFO, "tzdata.zi"), "utf8");
  const version = /^# version (\S+)/.exec(tzdata)?.[1] ?? "unknown";

  const map: Record<string, string> = {};
  for (const line of zoneTab.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [country, , zone] = line.split("\t");
    map[zone] = country;
  }
  let aliases = 0;
  for (const line of tzdata.split("\n")) {
    if (!line.startsWith("L ")) continue;
    const [, target, alias] = line.split(" ");
    if (map[alias] || !map[target]) continue;
    map[alias] = map[target];
    aliases += 1;
  }

  const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(OUT, `${JSON.stringify({ tzdata: version, zones: sorted }, null, 1)}\n`);
  console.log(`[timezones] tzdata ${version}: поясов ${Object.keys(sorted).length}, из них старых имён ${aliases}`);
};

await main();
