import React from "react";
import { Side } from "@/app/(components)/Compare/utils/compareModel";
import { compareFrame } from "@/app/(components)/Compare/frame";

export type SceneSide = {
  city: string;
  caption: string;
  temperature: number;
  state: string;
  time: string;
  icon: string;
  iconSun?: string;
  house: string;
  isNight: boolean;
  weatherCode: number;
};

export type SceneProps = {
  left: SceneSide;
  right: SceneSide;
  hero: string;
  date: string;
  logo: string;
  vertical: boolean;
  delta: { warm: Side | null; degrees: number };
};

const RAIN = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
const SNOW = new Set([71, 73, 75, 77, 85, 86]);
const CLEAR = new Set([0, 1]);
const STORM = new Set([95, 96, 99]);

const HOUSE_RATIO = 600 / 327;

export const isAlarming = (left: SceneSide, right: SceneSide): boolean =>
  STORM.has(left.weatherCode) || STORM.has(right.weatherCode);

const sky = ({ isNight, weatherCode }: SceneSide): string => {
  if (isNight)
    return "linear-gradient(180deg, #0d0928 0%, #241a56 48%, #3a2a7a 72%)";
  if (RAIN.has(weatherCode))
    return "linear-gradient(180deg, #161b3a 0%, #333c63 48%, #4a5583 72%)";
  if (SNOW.has(weatherCode))
    return "linear-gradient(180deg, #1e2650 0%, #4a5686 48%, #6d7aa1 72%)";
  if (CLEAR.has(weatherCode))
    return "linear-gradient(180deg, #16265e 0%, #4a6fc0 48%, #6f93dd 72%)";
  return "linear-gradient(180deg, #1a2148 0%, #3d477a 48%, #545f94 72%)";
};

const TOKENS = {
  horizontal: {
    bar: 165,
    barPadX: 40,
    barPadY: 18,
    halfPadX: 32,
    halfPadTop: 26,
    seam: 2,
    city: 38,
    caption: 26,
    temperature: 92,
    icon: 84,
    sun: 56,
    state: 28,
    stateLines: 2,
    time: 26,
    lineGap: 6,
    rowGap: 20,
    stackGap: 6,
    houseGap: 10,
    houseMax: 0.94,
    hero: 34,
    heroSmall: 28,
    heroLong: 108,
    metaGap: 12,
    meta: 22,
    logo: 32,
    delta: 46,
    deltaBox: 112,
    deltaInset: 40,
  },
  vertical: {
    bar: 194,
    barPadX: 48,
    barPadY: 22,
    halfPadX: 40,
    halfPadTop: 30,
    seam: 2,
    city: 44,
    caption: 30,
    temperature: 110,
    icon: 96,
    sun: 64,
    state: 34,
    stateLines: 1,
    time: 30,
    lineGap: 8,
    rowGap: 24,
    stackGap: 8,
    houseGap: 12,
    houseMax: 0.72,
    hero: 40,
    heroSmall: 32,
    heroLong: 108,
    metaGap: 14,
    meta: 26,
    logo: 36,
    delta: 52,
    deltaBox: 132,
    deltaInset: 48,
  },
};

type Tokens = (typeof TOKENS)["horizontal"];

type HouseBox = { width: number; height: number; left: number };

const Half = ({
  side,
  t,
  alarm,
  house,
  mirrored,
  seam,
  vertical,
}: {
  side: SceneSide;
  t: Tokens;
  alarm: boolean;
  house: HouseBox;
  mirrored: boolean;
  seam: boolean;
  vertical: boolean;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      flex: 1,
      minWidth: 0,
      position: "relative",
      overflow: "hidden",
      backgroundImage: sky(side),
      padding: `${t.halfPadTop}px ${t.halfPadX}px 0`,
      alignItems: mirrored ? "flex-end" : "flex-start",
      ...(seam
        ? vertical
          ? { borderBottom: `${t.seam}px solid rgba(255,255,255,0.12)` }
          : { borderRight: `${t.seam}px solid rgba(255,255,255,0.12)` }
        : {}),
    }}
  >
    <img
      alt=""
      src={side.house}
      width={house.width}
      height={house.height}
      style={{
        position: "absolute",
        bottom: 0,
        left: house.left,
        opacity: alarm ? 0.4 : 1,
      }}
    />

    <div
      style={{
        display: "flex",
        position: "absolute",
        inset: 0,
        backgroundImage:
          "linear-gradient(180deg, rgba(8,5,26,0.5) 0%, rgba(8,5,26,0.14) 40%, rgba(8,5,26,0) 66%)",
      }}
    />

    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        flexDirection: "column",
        gap: t.lineGap,
        alignItems: mirrored ? "flex-end" : "flex-start",
      }}
    >
      <div
        style={{
          display: "flex",
          maxWidth: "100%",
          alignItems: "baseline",
          gap: 10,
        }}
      >
        <div
          style={{
            fontSize: t.city,
            fontWeight: 700,
            color: "#ffffff",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {side.city}
        </div>
        {side.caption && (
          <div
            style={{
              fontSize: t.caption,
              color: "rgba(255,255,255,0.78)",
              whiteSpace: "nowrap",
            }}
          >
            {`· ${side.caption}`}
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          width: "100%",
          flexDirection: mirrored ? "row-reverse" : "row",
          alignItems: "center",
          gap: t.rowGap,
        }}
      >
        <div
          style={{
            fontSize: t.temperature,
            fontWeight: 700,
            color: "#ffffff",
            lineHeight: 1,
          }}
        >
          {`${Math.floor(side.temperature)}°`}
        </div>

        <div
          style={{
            display: "flex",
            position: "relative",
            width: t.icon,
            height: t.icon,
          }}
        >
          {side.iconSun && (
            <img
              alt=""
              src={side.iconSun}
              width={t.sun}
              height={t.sun}
              style={{ position: "absolute", top: -8, right: -14 }}
            />
          )}
          <img
            alt=""
            src={side.icon}
            width={t.icon}
            height={t.icon}
            style={{ position: "absolute", top: 0, left: 0 }}
          />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
            gap: t.stackGap,
            alignItems: mirrored ? "flex-end" : "flex-start",
          }}
        >
          <div
            style={{
              fontSize: t.state,
              color: "#ffffff",
              textAlign: mirrored ? "right" : "left",
            }}
          >
            {side.state}
          </div>
          <div style={{ fontSize: t.time, color: "rgba(255,255,255,0.66)" }}>
            {side.time}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const CompareScene = ({
  left,
  right,
  hero,
  date,
  logo,
  vertical,
  delta,
}: SceneProps) => {
  const t = vertical ? TOKENS.vertical : TOKENS.horizontal;
  const frame = compareFrame(vertical);
  const alarm = isAlarming(left, right);

  const halfWidth = vertical ? frame.width : frame.width / 2;
  const halfHeight = vertical
    ? (frame.height - t.bar) / 2
    : frame.height - t.bar;

  const stack =
    Math.round(t.state * 1.25) * t.stateLines +
    t.stackGap +
    Math.round(t.time * 1.25);
  const textHeight =
    Math.round(t.city * 1.2) +
    t.lineGap +
    Math.max(t.temperature, t.icon, stack);

  const houseWidth = Math.min(
    Math.round(
      (halfHeight - t.halfPadTop - textHeight - t.houseGap) * HOUSE_RATIO,
    ),
    Math.round(halfWidth * t.houseMax),
  );

  const house: HouseBox = {
    width: houseWidth,
    height: Math.round(houseWidth / HOUSE_RATIO),
    left: Math.round((halfWidth - houseWidth) / 2),
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#100c26",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          flex: 1,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Half
          side={left}
          t={t}
          alarm={alarm}
          house={house}
          mirrored={false}
          seam
          vertical={vertical}
        />
        <Half
          side={right}
          t={t}
          alarm={alarm}
          house={house}
          mirrored={!vertical}
          seam={false}
          vertical={vertical}
        />

        {delta.warm && (
          <div
            style={{
              position: "absolute",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              top: "50%",
              ...(vertical
                ? { right: t.deltaInset, transform: "translateY(-100%)" }
                : { left: "50%", transform: "translate(-50%, -50%)" }),
              width: t.deltaBox,
              height: t.deltaBox,
              borderRadius: t.deltaBox / 2,
              backgroundColor: "#150f38",
              border: "4px solid rgba(255,255,255,0.2)",
              fontSize: t.delta,
              fontWeight: 700,
              color: delta.warm === "right" ? "#f7b56b" : "#7cc5f5",
            }}
          >
            {`${delta.warm === "right" ? "+" : "−"}${delta.degrees}°`}
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: `${t.barPadY}px ${t.barPadX}px`,
          backgroundImage: "linear-gradient(180deg, #191341 0%, #100c26 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: hero.length > t.heroLong ? t.heroSmall : t.hero,
            color: alarm ? "#f7b56b" : "#ffffff",
            fontWeight: alarm ? 700 : 500,
            textAlign: "center",
            lineHeight: 1.25,
          }}
        >
          {hero}
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: t.metaGap,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: t.meta,
              color: "rgba(255,255,255,0.5)",
            }}
          >
            {date}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img
              alt=""
              src={logo}
              width={t.logo}
              height={t.logo}
              style={{ borderRadius: t.logo / 2 }}
            />
            <div
              style={{
                fontSize: t.meta + 4,
                fontWeight: 700,
                color: "rgba(255,255,255,0.85)",
              }}
            >
              Verso
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompareScene;
