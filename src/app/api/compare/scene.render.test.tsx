import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import CompareScene, { SceneSide } from "@/app/api/compare/scene";
import { compareFrame } from "@/app/(components)/Compare/frame";
import { getDetailedIconName } from "@/utils/getWeatherIcon";

const asset = async (relative: string): Promise<string> => {
  const file = await readFile(path.join(process.cwd(), "public", relative));
  return `data:image/png;base64,${file.toString("base64")}`;
};

const side = async (
  code: number,
  city: string,
  isNight: boolean,
): Promise<SceneSide> => {
  const icon = getDetailedIconName(code, isNight);

  return {
    city,
    caption: "Я",
    captionIcon: "mine",
    temperature: 21,
    state: "состояние",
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

const render = async (code: number, vertical: boolean): Promise<number> => {
  const [regular, bold] = await Promise.all([
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Regular.ttf")),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Bold.ttf")),
  ]);

  const response = new ImageResponse(
    (
      <CompareScene
        left={await side(code, "Херсон", code % 2 === 0)}
        right={await side(0, "Киев", false)}
        hero="Погода почти одинаковая. И погулять там же."
        date="13 августа 2026"
        logo={await asset("logo.png")}
        cloud={await asset("weather/2.png")}
        vertical={vertical}
        delta={{ warm: "left", degrees: 3 }}
      />
    ),
    {
      ...compareFrame(vertical),
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
      ],
    },
  );

  return (await response.arrayBuffer()).byteLength;
};

describe("картинка сравнения собирается", () => {
  const codes = [0, 1, 2, 3, 45, 71, 96];

  it.each(codes)("код %i, горизонтальный кадр", async (code) => {
    expect(await render(code, false)).toBeGreaterThan(10000);
  });

  it("вертикальный кадр", async () => {
    expect(await render(96, true)).toBeGreaterThan(10000);
  });
});
