import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import CompareScene, { SceneSide, sceneLayout } from "@/app/api/compare/scene";
import { COMPARE_FRAME } from "@/app/(components)/Compare/frame";
import { CHAIN_BUDGET } from "@/app/(components)/Compare/utils/chainBuilder";
import { getDetailedIconName } from "@/utils/getWeatherIcon";

const SHORT_HERO = "Погода почти одинаковая. И погулять там же.";

const LONG_HERO =
  "Херсон печёт, Клайпеда легче — и это не в плюс, а именно по числам +30° и +20°, а значит, печёт с 00:00 — к вечеру ноги будут гудеть даже без прогулки. А вот Клайпеда стоит особняком, и промокшие кроссовки к вечеру будут сухими, так что гулять можно.";

const asset = async (relative: string): Promise<string> => {
  const file = await readFile(path.join(process.cwd(), "public", relative));
  return `data:image/png;base64,${file.toString("base64")}`;
};

const side = async (
  code: number,
  city: string,
  caption: string,
  isNight: boolean,
): Promise<SceneSide> => {
  const icon = getDetailedIconName(code, isNight);

  return {
    city,
    caption,
    captionIcon: "mine",
    temperature: 21,
    state: "Малооблачно",
    icon: await asset(`weather/${icon.code}.png`),
    iconRatio: 312 / 206,
    iconSun: icon.sun
      ? await asset(`weather/${isNight ? "0.night" : "0"}.png`)
      : undefined,
    house: await asset("shared/house.scene.png"),
    isNight,
    weatherCode: code,
  };
};

const renderScene = async (
  code: number,
  hero: string,
): Promise<ArrayBuffer> => {
  const [regular, bold] = await Promise.all([
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Regular.ttf")),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Bold.ttf")),
  ]);

  const response = new ImageResponse(
    (
      <CompareScene
        left={await side(code, "Херсон", "Я", code % 2 === 0)}
        right={await side(0, "Клайпеда", "Литва", false)}
        hero={hero}
        date="13 августа 2026"
        logo={await asset("logo.png")}
        cloud={await asset("weather/2.png")}
        delta={{ warm: "left", degrees: 3 }}
      />
    ),
    {
      ...COMPARE_FRAME,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
      ],
    },
  );

  return response.arrayBuffer();
};

describe("картинка сравнения собирается", () => {
  const codes = [0, 1, 2, 3, 45, 71, 96];

  it.each(codes)("код %i, короткая фраза", async (code) => {
    expect((await renderScene(code, SHORT_HERO)).byteLength).toBeGreaterThan(
      10000,
    );
  });

  it("фраза на весь бюджет цепочки, в том числе жирная при грозе", async () => {
    expect(LONG_HERO.length).toBe(250);
    for (const code of [2, 96]) {
      expect((await renderScene(code, LONG_HERO)).byteLength).toBeGreaterThan(
        10000,
      );
    }
  });
});

describe("раскладка кадра", () => {
  it("при фразе на весь бюджет цепочки подписи помещаются в панель", () => {
    const layout = sceneLayout("слово ".repeat(CHAIN_BUDGET / 6).trim());
    expect(layout.panel.height).toBeGreaterThanOrEqual(layout.labels);
  });

  it("строки фразы считаются переносом по словам, а не делением длины", () => {
    expect(sceneLayout(SHORT_HERO).heroLines).toBe(2);
    expect(sceneLayout(LONG_HERO).heroLines).toBeGreaterThanOrEqual(6);
  });
});
