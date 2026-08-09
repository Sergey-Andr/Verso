import React from "react";
import { Side } from "@/app/(components)/Compare/utils/compareModel";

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

export const isAlarming = (left: SceneSide, right: SceneSide): boolean =>
  STORM.has(left.weatherCode) || STORM.has(right.weatherCode);

const sky = ({ isNight, weatherCode }: SceneSide): string => {
  if (isNight) return "linear-gradient(180deg, #1d1550 0%, #362a75 100%)";
  if (RAIN.has(weatherCode))
    return "linear-gradient(180deg, #3b4160 0%, #5b5f7d 100%)";
  if (SNOW.has(weatherCode))
    return "linear-gradient(180deg, #4a5570 0%, #7d87a3 100%)";
  if (CLEAR.has(weatherCode))
    return "linear-gradient(180deg, #3c62b8 0%, #7ba7e8 100%)";
  return "linear-gradient(180deg, #46538c 0%, #7f8bbd 100%)";
};

// Кегли заданы долей высоты кадра: картинку смотрят примерно в треть размера
// и в диалоге, и в чужой переписке, поэтому мельче 4% высоты текст нечитаем.
const TOKENS = {
  horizontal: {
    pad: 24,
    gap: 24,
    halfPad: 32,
    city: 44,
    caption: 30,
    temperature: 120,
    sun: 76,
    state: 34,
    time: 30,
    hero: 40,
    heroGap: 24,
    delta: 48,
    deltaBox: 118,
    footer: 26,
    footerGap: 20,
    logo: 40,
    house: 0.62,
    icon: 118,
  },
  vertical: {
    pad: 28,
    gap: 24,
    halfPad: 32,
    city: 48,
    caption: 32,
    temperature: 132,
    sun: 82,
    state: 38,
    time: 32,
    hero: 44,
    heroGap: 24,
    delta: 52,
    deltaBox: 132,
    footer: 28,
    footerGap: 20,
    logo: 44,
    house: 0.72,
    icon: 128,
  },
};

type Tokens = (typeof TOKENS)["horizontal"];

const Half = ({
  side,
  t,
  alarm,
  houseWidth,
}: {
  side: SceneSide;
  t: Tokens;
  alarm: boolean;
  houseWidth: number;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      flex: 1,
      minWidth: 0,
      borderRadius: 32,
      backgroundImage: sky(side),
      border: "1px solid rgba(255,255,255,0.14)",
      padding: t.halfPad,
      position: "relative",
      overflow: "hidden",
    }}
  >
    <img
      alt=""
      src={side.house}
      width={houseWidth}
      height={Math.round((houseWidth * 327) / 600)}
      style={{
        position: "absolute",
        right: -18,
        bottom: 0,
        opacity: alarm ? 0.4 : 1,
      }}
    />

    <div
      style={{
        display: "flex",
        position: "absolute",
        inset: 0,
        backgroundImage:
          "linear-gradient(180deg, rgba(9,6,30,0.72) 0%, rgba(9,6,30,0.38) 46%, rgba(9,6,30,0.04) 78%)",
      }}
    />

    <div
      style={{
        display: "flex",
        position: "absolute",
        inset: 0,
        backgroundImage:
          "linear-gradient(90deg, rgba(9,6,30,0.62) 0%, rgba(9,6,30,0.28) 42%, rgba(9,6,30,0) 72%)",
      }}
    />

    <div
      style={{
        display: "flex",
        position: "relative",
        alignItems: "baseline",
        gap: 12,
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
        <div style={{ fontSize: t.caption, color: "rgba(255,255,255,0.78)" }}>
          {`· ${side.caption}`}
        </div>
      )}
    </div>

    <div
      style={{
        display: "flex",
        position: "relative",
        alignItems: "center",
        gap: 16,
        marginTop: 8,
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
    </div>

    <div
      style={{
        display: "flex",
        position: "relative",
        alignItems: "baseline",
        gap: 16,
        marginTop: 8,
      }}
    >
      <div style={{ fontSize: t.state, color: "#ffffff" }}>{side.state}</div>
      <div style={{ fontSize: t.time, color: "rgba(255,255,255,0.66)" }}>
        {side.time}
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
  const alarm = isAlarming(left, right);
  const frameWidth = vertical ? 1080 : 1200;
  const halfWidth = vertical
    ? frameWidth - t.pad * 2
    : (frameWidth - t.pad * 2 - t.gap) / 2;
  const houseWidth = Math.round(halfWidth * t.house);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: t.pad,
        backgroundImage:
          "linear-gradient(145deg, #191338 0%, #241a4d 55%, #120e2a 100%)",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          flex: 1,
          gap: t.gap,
          position: "relative",
        }}
      >
        <Half side={left} t={t} alarm={alarm} houseWidth={houseWidth} />
        <Half side={right} t={t} alarm={alarm} houseWidth={houseWidth} />

        {delta.warm && (
          <div
            style={{
              position: "absolute",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              left: "50%",
              ...(vertical
                ? { top: "50%", transform: "translate(-50%, -50%)" }
                : { bottom: -20, transform: "translateX(-50%)" }),
              width: t.deltaBox,
              height: t.deltaBox,
              borderRadius: t.deltaBox / 2,
              backgroundColor: "#120e2b",
              border: "4px solid rgba(255,255,255,0.18)",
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
          justifyContent: "center",
          marginTop: t.heroGap,
          fontSize: t.hero,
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
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: t.footerGap,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: t.footer,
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
              fontSize: t.footer + 4,
              fontWeight: 700,
              color: "rgba(255,255,255,0.85)",
            }}
          >
            Verso
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompareScene;
