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
  scale?: number;
  delta: { warm: Side | null; degrees: number };
};

const RAIN = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
const SNOW = new Set([71, 73, 75, 77, 85, 86]);
const CLEAR = new Set([0, 1]);
const STORM = new Set([95, 96, 99]);

const HOUSE_RATIO = 780 / 726;
const BRAND_STRIP =
  "linear-gradient(90deg, #4b6bd6 0%, #a35ce8 45%, #e05fb8 100%)";

export const isAlarming = (left: SceneSide, right: SceneSide): boolean =>
  STORM.has(left.weatherCode) || STORM.has(right.weatherCode);

const sky = ({ isNight, weatherCode }: SceneSide): string => {
  if (isNight)
    return "linear-gradient(180deg, #0b0724 0%, #1d1550 46%, #2f2270 78%)";
  if (STORM.has(weatherCode))
    return "linear-gradient(180deg, #14162f 0%, #2b2c4c 46%, #3d3d63 78%)";
  if (RAIN.has(weatherCode))
    return "linear-gradient(180deg, #161c3c 0%, #2f3a63 46%, #465278 78%)";
  if (SNOW.has(weatherCode))
    return "linear-gradient(180deg, #1c2450 0%, #414d80 46%, #67739c 78%)";
  if (CLEAR.has(weatherCode))
    return "linear-gradient(180deg, #14275e 0%, #3f63b4 46%, #6b90d8 78%)";
  return "linear-gradient(180deg, #181f45 0%, #363f74 46%, #4e578c 78%)";
};

const speck = (seed: number, count: number): Array<[number, number]> => {
  const marks: Array<[number, number]> = [];
  let value = seed;
  const next = () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
  for (let warm = 0; warm < 12; warm += 1) next();
  for (let index = 0; index < count; index += 1) {
    marks.push([next() * 100, next() * 100]);
  }
  return marks;
};

const RAIN_MARKS = speck(7, 26);
const SNOW_MARKS = speck(23, 24);
const STAR_MARKS = speck(91, 30);

const TOKENS = {
  horizontal: {
    band: 190,
    pad: 48,
    name: 34,
    track: 3,
    caption: 26,
    temperature: 128,
    state: 28,
    stackMax: 224,
    time: 26,
    nameGap: 18,
    rowGap: 22,
    stackGap: 6,
    houseGap: 8,
    houseOverlap: 34,
    pillWidth: 122,
    pillHeight: 58,
    delta: 38,
    phrase: 36,
    phraseGap: 46,
    phraseLong: 96,
    phraseSmall: 30,
    meta: 24,
    logo: 32,
    accent: 6,
    icon: 44,
    sun: 30,
  },
  vertical: {
    band: 220,
    pad: 56,
    name: 40,
    track: 4,
    caption: 30,
    temperature: 150,
    state: 36,
    stackMax: 360,
    time: 30,
    nameGap: 20,
    rowGap: 24,
    stackGap: 8,
    houseGap: 12,
    houseOverlap: 28,
    pillWidth: 148,
    pillHeight: 70,
    delta: 46,
    phrase: 42,
    phraseGap: 44,
    phraseLong: 88,
    phraseSmall: 34,
    meta: 28,
    logo: 36,
    accent: 7,
    icon: 50,
    sun: 34,
  },
};

type Tokens = (typeof TOKENS)["horizontal"];

const scaled = (tokens: Tokens, scale: number): Tokens =>
  Object.fromEntries(
    Object.entries(tokens).map(([key, value]) => [
      key,
      Math.round(value * scale),
    ]),
  ) as Tokens;

const Layer = ({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: React.ReactNode;
}) => (
  <div
    style={{
      display: "flex",
      position: "absolute",
      left: 0,
      top: 0,
      width,
      height,
    }}
  >
    {children}
  </div>
);

const Weather = ({
  side,
  t,
  box,
}: {
  side: SceneSide;
  t: Tokens;
  box: { width: number; height: number };
}) => {
  if (side.isNight && CLEAR.has(side.weatherCode)) {
    return (
      <Layer width={box.width} height={box.height}>
        {STAR_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round(((8 + y * 0.5) / 100) * box.height),
              width: index % 5 === 0 ? t.accent : Math.round(t.accent / 2),
              height: index % 5 === 0 ? t.accent : Math.round(t.accent / 2),
              borderRadius: t.accent,
              backgroundColor: "rgba(255,255,255,0.62)",
            }}
          />
        ))}
      </Layer>
    );
  }

  if (SNOW.has(side.weatherCode)) {
    return (
      <Layer width={box.width} height={box.height}>
        {SNOW_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round(((24 + y * 0.66) / 100) * box.height),
              width:
                index % 3 === 0 ? t.accent * 2 : Math.round(t.accent * 1.3),
              height:
                index % 3 === 0 ? t.accent * 2 : Math.round(t.accent * 1.3),
              borderRadius: t.accent * 2,
              backgroundColor: "rgba(255,255,255,0.72)",
            }}
          />
        ))}
      </Layer>
    );
  }

  if (RAIN.has(side.weatherCode)) {
    return (
      <Layer width={box.width} height={box.height}>
        {RAIN_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round(((24 + y * 0.66) / 100) * box.height),
              width: Math.max(3, Math.round(t.accent / 2)),
              height: t.accent * (index % 4 === 0 ? 9 : 6),
              borderRadius: t.accent,
              backgroundColor: "rgba(255,255,255,0.5)",
              transform: "rotate(14deg)",
            }}
          />
        ))}
      </Layer>
    );
  }

  return null;
};

const FOREGROUND_MARKS = speck(53, 14);

const Foreground = ({
  side,
  t,
  box,
}: {
  side: SceneSide;
  t: Tokens;
  box: {
    left: number;
    top: number;
    width: number;
    height: number;
    frame: { width: number; height: number };
  };
}) => {
  const snowy = SNOW.has(side.weatherCode);
  if (!snowy && !RAIN.has(side.weatherCode)) return null;

  return (
    <Layer width={box.frame.width} height={box.frame.height}>
      {FOREGROUND_MARKS.map(([x, y], index) => (
        <div
          key={index}
          style={{
            position: "absolute",
            left: Math.round(box.left + (x / 100) * box.width),
            top: Math.round(box.top + (y / 100) * box.height),
            width: snowy ? t.accent * 2 : Math.max(3, Math.round(t.accent / 2)),
            height: snowy ? t.accent * 2 : t.accent * 8,
            borderRadius: t.accent * 2,
            backgroundColor: snowy
              ? "rgba(255,255,255,0.85)"
              : "rgba(255,255,255,0.62)",
            ...(snowy ? {} : { transform: "rotate(14deg)" }),
          }}
        />
      ))}
    </Layer>
  );
};

const Half = ({
  side,
  t,
  mirrored,
  textMax,
  box,
}: {
  side: SceneSide;
  t: Tokens;
  mirrored: boolean;
  textMax: number | string;
  box: { width: number; height: number };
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
      padding: t.pad,
      alignItems: mirrored ? "flex-end" : "flex-start",
    }}
  >
    <Weather side={side} t={t} box={box} />

    <div
      style={{
        display: "flex",
        position: "absolute",
        inset: 0,
        backgroundImage:
          "linear-gradient(180deg, rgba(6,4,20,0.46) 0%, rgba(6,4,20,0.1) 34%, rgba(6,4,20,0) 58%)",
      }}
    />

    <div
      style={{
        display: "flex",
        position: "relative",
        maxWidth: textMax,
        alignItems: "baseline",
        gap: t.stackGap * 2,
      }}
    >
      <div
        style={{
          fontSize: t.name,
          fontWeight: 700,
          letterSpacing: t.track,
          color: "#ffffff",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {side.city.toUpperCase()}
      </div>
      {side.caption && (
        <div
          style={{
            fontSize: t.caption,
            color: "rgba(255,255,255,0.66)",
            whiteSpace: "nowrap",
          }}
        >
          {side.caption}
        </div>
      )}
    </div>

    <div
      style={{
        display: "flex",
        position: "relative",
        marginTop: t.nameGap,
        maxWidth: textMax,
        flexWrap: "wrap",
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
          flexShrink: 0,
        }}
      >
        {`${Math.floor(side.temperature)}°`}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          maxWidth: t.stackMax,
          gap: t.stackGap,
          alignItems: mirrored ? "flex-end" : "flex-start",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexDirection: mirrored ? "row-reverse" : "row",
            gap: t.stackGap * 2,
          }}
        >
          <div
            style={{
              display: "flex",
              position: "relative",
              flexShrink: 0,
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
                style={{
                  position: "absolute",
                  top: -t.stackGap,
                  right: -t.stackGap * 2,
                }}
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
          <div style={{ fontSize: t.state, color: "#ffffff" }}>
            {side.state}
          </div>
        </div>
        <div style={{ fontSize: t.time, color: "rgba(255,255,255,0.6)" }}>
          {side.time}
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
  scale = 1,
  delta,
}: SceneProps) => {
  const t = scaled(vertical ? TOKENS.vertical : TOKENS.horizontal, scale);
  const frame = compareFrame(vertical, scale);
  const alarm = isAlarming(left, right);

  const skyHeight = frame.height - t.band;
  const halfWidth = vertical ? frame.width : frame.width / 2;
  const halfHeight = vertical ? skyHeight / 2 : skyHeight;

  const textHeight =
    t.pad + Math.round(t.name * 1.2) + t.nameGap + t.temperature + t.houseGap;

  const houseWidth = vertical
    ? Math.round(frame.width * 0.46)
    : Math.round((skyHeight - textHeight + t.houseOverlap) * HOUSE_RATIO);
  const houseHeight = Math.round(houseWidth / HOUSE_RATIO);
  const textMax = vertical ? frame.width - houseWidth - t.pad * 2 : "100%";

  const housePlace = (index: number) => ({
    top:
      (vertical ? halfHeight * (index + 1) : skyHeight) +
      t.houseOverlap -
      houseHeight,
    left: vertical
      ? frame.width - t.pad - houseWidth
      : halfWidth * index + Math.round((halfWidth - houseWidth) / 2),
  });

  const pillPlace = vertical
    ? { top: halfHeight - t.pillHeight / 2, left: t.pad }
    : {
        top: Math.round(skyHeight * 0.46 - t.pillHeight / 2),
        left: Math.round(frame.width / 2 - t.pillWidth / 2),
      };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        backgroundColor: "#0d0a22",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          height: skyHeight,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Half
          side={left}
          t={t}
          mirrored={false}
          textMax={textMax}
          box={{ width: halfWidth, height: halfHeight }}
        />
        <Half
          side={right}
          t={t}
          mirrored={!vertical}
          textMax={textMax}
          box={{ width: halfWidth, height: halfHeight }}
        />

        <div
          style={{
            display: "flex",
            position: "absolute",
            backgroundColor: "rgba(255,255,255,0.16)",
            ...(vertical
              ? { left: 0, right: 0, top: halfHeight, height: 2 }
              : { top: 0, bottom: 0, left: halfWidth - 1, width: 2 }),
          }}
        />

        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: Math.round(t.band / 2),
            backgroundImage:
              "linear-gradient(180deg, rgba(13,10,34,0) 0%, rgba(13,10,34,0.8) 100%)",
          }}
        />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: t.band,
          padding: `${t.phraseGap}px ${t.pad}px ${Math.round(t.pad / 2)}px`,
          backgroundColor: "#0d0a22",
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            fontSize: hero.length > t.phraseLong ? t.phraseSmall : t.phrase,
            color: alarm ? "#f7b56b" : "#ffffff",
            fontWeight: alarm ? 700 : 500,
            textAlign: "center",
            lineHeight: 1.3,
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
            marginTop: t.stackGap * 2,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: t.meta,
              color: "rgba(255,255,255,0.45)",
            }}
          >
            {date}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: t.stackGap * 2,
            }}
          >
            <img
              alt=""
              src={logo}
              width={t.logo}
              height={t.logo}
              style={{ borderRadius: t.logo / 2 }}
            />
            <div
              style={{
                fontSize: t.meta,
                fontWeight: 700,
                letterSpacing: Math.round(t.track / 2),
                color: "rgba(255,255,255,0.85)",
              }}
            >
              VERSO
            </div>
          </div>
        </div>
      </div>

      {[left, right].map((side, index) => {
        const place = housePlace(index);
        return (
          <img
            key={index}
            alt=""
            src={side.house}
            width={houseWidth}
            height={houseHeight}
            style={{
              position: "absolute",
              top: place.top,
              left: place.left,
              opacity: alarm ? 0.45 : 1,
            }}
          />
        );
      })}

      {[left, right].map((side, index) => (
        <Foreground
          key={index}
          side={side}
          t={t}
          box={{
            left: vertical ? 0 : halfWidth * index,
            top: vertical
              ? halfHeight * index + halfHeight * 0.3
              : skyHeight * 0.3,
            width: halfWidth,
            height: (vertical ? halfHeight : skyHeight) * 0.62,
            frame,
          }}
        />
      ))}

      <div
        style={{
          display: "flex",
          position: "absolute",
          alignItems: "center",
          justifyContent: "center",
          top: pillPlace.top,
          left: pillPlace.left,
          width: t.pillWidth,
          height: t.pillHeight,
          borderRadius: Math.round(t.pillHeight / 2),
          backgroundColor: "#0d0a22",
          border: `${Math.max(2, Math.round(t.accent / 2))}px solid rgba(255,255,255,0.22)`,
          fontSize: t.delta,
          fontWeight: 700,
          color:
            delta.warm === "right"
              ? "#f7b56b"
              : delta.warm === "left"
                ? "#7cc5f5"
                : "rgba(255,255,255,0.7)",
        }}
      >
        {delta.warm
          ? `${delta.warm === "right" ? "+" : "−"}${delta.degrees}°`
          : "="}
      </div>

      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: t.accent,
          backgroundImage: BRAND_STRIP,
        }}
      />
    </div>
  );
};

export default CompareScene;
