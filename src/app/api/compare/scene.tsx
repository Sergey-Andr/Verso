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

export type SceneRow = {
  label: string;
  left: string;
  right: string;
  notable: boolean;
};

export type SceneProps = {
  left: SceneSide;
  right: SceneSide;
  rows: SceneRow[];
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
const WARM = "#f7b56b";
const COOL = "#7cc5f5";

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
const FOREGROUND_MARKS = speck(53, 14);

const TOKENS = {
  horizontal: {
    skyGap: 26,
    padTop: 34,
    padSide: 44,
    axis: 208,
    axisPad: 26,
    name: 33,
    track: 3,
    caption: 22,
    captionGap: 10,
    temperature: 114,
    headGap: 10,
    stateGap: 14,
    state: 30,
    icon: 40,
    sun: 26,
    time: 24,
    rowsGap: 26,
    rowHeight: 48,
    rowLabel: 20,
    rowValue: 31,
    pillWidth: 132,
    pillHeight: 58,
    delta: 36,
    houseOverlap: 10,
    houseGutter: 64,
    phrase: 37,
    phraseLong: 78,
    phraseSmall: 30,
    meta: 23,
    logo: 30,
    accent: 6,
    seam: 150,
  },
  vertical: {
    skyGap: 34,
    padTop: 150,
    padSide: 48,
    axis: 232,
    axisPad: 28,
    name: 44,
    track: 4,
    caption: 28,
    captionGap: 12,
    temperature: 164,
    headGap: 12,
    stateGap: 18,
    state: 26,
    icon: 48,
    sun: 34,
    time: 30,
    rowsGap: 34,
    rowHeight: 58,
    rowLabel: 23,
    rowValue: 36,
    pillWidth: 152,
    pillHeight: 68,
    delta: 42,
    houseOverlap: 14,
    houseGutter: 72,
    phrase: 44,
    phraseLong: 74,
    phraseSmall: 36,
    meta: 27,
    logo: 34,
    accent: 7,
    seam: 170,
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
  left = 0,
  top = 0,
  children,
}: {
  width: number;
  height: number;
  left?: number;
  top?: number;
  children: React.ReactNode;
}) => (
  <div
    style={{
      display: "flex",
      position: "absolute",
      left,
      top,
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
  box: { left: number; width: number; height: number };
}) => {
  if (side.isNight && CLEAR.has(side.weatherCode)) {
    return (
      <Layer width={box.width} height={box.height} left={box.left}>
        {STAR_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round(((6 + y * 0.62) / 100) * box.height),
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
      <Layer width={box.width} height={box.height} left={box.left}>
        {SNOW_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round((y / 100) * box.height),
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
      <Layer width={box.width} height={box.height} left={box.left}>
        {RAIN_MARKS.map(([x, y], index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round((y / 100) * box.height),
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

const Grid = ({
  t,
  column,
  height,
  left,
  center,
  right,
}: {
  t: Tokens;
  column: number;
  height?: number;
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      ...(height ? { height } : {}),
    }}
  >
    <div
      style={{
        display: "flex",
        width: column,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingLeft: t.padSide,
        paddingRight: t.axisPad,
      }}
    >
      {left}
    </div>
    <div
      style={{
        display: "flex",
        width: t.axis,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {center}
    </div>
    <div
      style={{
        display: "flex",
        width: column,
        justifyContent: "flex-start",
        alignItems: "center",
        paddingLeft: t.axisPad,
        paddingRight: t.padSide,
      }}
    >
      {right}
    </div>
  </div>
);

const Name = ({
  side,
  t,
  mirrored,
  size,
  width,
}: {
  side: SceneSide;
  t: Tokens;
  mirrored: boolean;
  size: number;
  width: number;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: mirrored ? "flex-start" : "flex-end",
      maxWidth: "100%",
    }}
  >
    <div
      style={{
        maxWidth: width,
        fontSize: size,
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
          display: "flex",
          alignItems: "center",
          marginTop: t.captionGap,
          padding: `${Math.round(t.caption / 4)}px ${Math.round(t.caption * 0.7)}px`,
          borderRadius: t.caption,
          backgroundColor: "rgba(255,255,255,0.14)",
          fontSize: t.caption,
          color: "rgba(255,255,255,0.86)",
          whiteSpace: "nowrap",
        }}
      >
        {side.caption}
      </div>
    )}
  </div>
);

const State = ({
  side,
  t,
  mirrored,
  showTime,
  width,
}: {
  side: SceneSide;
  t: Tokens;
  mirrored: boolean;
  showTime: boolean;
  width: number;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: mirrored ? "flex-start" : "flex-end",
      maxWidth: "100%",
    }}
  >
    <div
      style={{
        display: "flex",
        flexDirection: mirrored ? "row-reverse" : "row",
        alignItems: "center",
        gap: Math.round(t.stateGap / 2),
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
              top: -Math.round(t.sun / 5),
              right: -Math.round(t.sun / 4),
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
      <div
        style={{
          maxWidth: width,
          fontSize: t.state,
          lineHeight: 1.2,
          color: "#ffffff",
          textAlign: mirrored ? "left" : "right",
        }}
      >
        {side.state}
      </div>
    </div>
    {showTime && (
      <div
        style={{
          marginTop: Math.round(t.captionGap / 2),
          fontSize: t.time,
          color: "rgba(255,255,255,0.5)",
          whiteSpace: "nowrap",
        }}
      >
        {side.time}
      </div>
    )}
  </div>
);

const Value = ({
  text,
  t,
  notable,
}: {
  text: string;
  t: Tokens;
  notable: boolean;
}) => (
  <div
    style={{
      fontSize: t.rowValue,
      fontWeight: notable ? 700 : 400,
      color: notable ? "#ffffff" : "rgba(255,255,255,0.46)",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

const CompareScene = ({
  left,
  right,
  rows,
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

  const showTime = Boolean(left.time && right.time && left.time !== right.time);

  const heroSize = hero.length > t.phraseLong ? t.phraseSmall : t.phrase;
  const heroLines = Math.min(
    3,
    Math.max(
      1,
      Math.ceil(
        (hero.length * heroSize * 0.58) / (frame.width - t.padSide * 2),
      ),
    ),
  );
  const bandPad = Math.round(t.padSide / 2);
  const metaHeight = Math.max(t.logo, Math.round(t.meta * 1.3));
  const band =
    t.rowsGap +
    heroLines * Math.round(heroSize * 1.3) +
    rows.length * t.rowHeight +
    metaHeight +
    bandPad;
  const skyHeight = frame.height - band;
  const halfWidth = Math.round(frame.width / 2);
  const column = Math.round((frame.width - t.axis) / 2);

  const headHeight =
    t.name +
    (left.caption || right.caption
      ? t.captionGap + Math.round(t.caption * 1.5)
      : 0);
  const sideWidth = column - t.axisPad - t.padSide;
  const nameSize = (text: string): number => {
    const letters = Math.max(text.length, 1);
    const natural = letters * (t.name * 0.72 + t.track);
    if (natural <= sideWidth) return t.name;
    return Math.max(
      Math.round(t.name * 0.6),
      Math.floor((sideWidth - letters * t.track) / (letters * 0.72)),
    );
  };
  const stateWidth = column - t.axisPad - t.padSide - t.icon - t.stateGap;
  const stateCharWidth = t.state * 0.62;
  const stateNatural = (text: string) =>
    Math.ceil(text.length * stateCharWidth);
  const stateBox = (text: string) => {
    const natural = stateNatural(text);
    return natural <= stateWidth
      ? natural
      : Math.min(
          stateWidth,
          Math.ceil(natural / 2) + Math.round(stateCharWidth * 4),
        );
  };
  const stateLines =
    Math.max(stateNatural(left.state), stateNatural(right.state)) > stateWidth
      ? 2
      : 1;
  const stateHeight =
    Math.max(t.icon, stateLines * Math.round(t.state * 1.2)) +
    (showTime ? Math.round(t.captionGap / 2) + t.time : 0);
  const contentHeight =
    t.padTop +
    headHeight +
    t.headGap +
    t.temperature +
    t.stateGap +
    stateHeight;

  const houseByWidth = Math.round(
    (halfWidth - Math.round(t.houseGutter / 2) - t.houseGutter) / HOUSE_RATIO,
  );
  const houseBySpace = skyHeight - contentHeight - t.skyGap + t.houseOverlap;
  const houseHeight = Math.max(0, Math.min(houseByWidth, houseBySpace));
  const houseWidth = Math.round(houseHeight * HOUSE_RATIO);
  const houseTop = skyHeight + t.houseOverlap - houseHeight;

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
          position: "absolute",
          left: 0,
          top: 0,
          width: frame.width,
          height: skyHeight,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            width: halfWidth,
            height: skyHeight,
            backgroundImage: sky(left),
          }}
        />
        <div
          style={{
            display: "flex",
            width: frame.width - halfWidth,
            height: skyHeight,
            backgroundImage: sky(right),
          }}
        />

        <Weather
          side={left}
          t={t}
          box={{ left: 0, width: halfWidth, height: skyHeight }}
        />
        <Weather
          side={right}
          t={t}
          box={{ left: halfWidth, width: halfWidth, height: skyHeight }}
        />

        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            bottom: 0,
            left: halfWidth - Math.round(t.seam / 2),
            width: t.seam,
            backgroundImage:
              "linear-gradient(90deg, rgba(6,4,20,0) 0%, rgba(6,4,20,0.2) 50%, rgba(6,4,20,0) 100%)",
          }}
        />

        <div
          style={{
            display: "flex",
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(180deg, rgba(6,4,20,0.42) 0%, rgba(6,4,20,0.12) 40%, rgba(6,4,20,0) 62%)",
          }}
        />

        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: Math.round(band / 2),
            backgroundImage:
              "linear-gradient(180deg, rgba(13,10,34,0) 0%, rgba(13,10,34,0.82) 100%)",
          }}
        />
      </div>

      {[left, right].map((side, index) => (
        <img
          key={index}
          alt=""
          src={side.house}
          width={houseWidth}
          height={houseHeight}
          style={{
            position: "absolute",
            top: houseTop,
            left:
              index === 0
                ? halfWidth - Math.round(t.houseGutter / 2) - houseWidth
                : halfWidth + Math.round(t.houseGutter / 2),
            opacity: alarm ? 0.45 : 1,
            ...(index === 1 ? { transform: "scaleX(-1)" } : {}),
          }}
        />
      ))}

      {[left, right].map((side, index) => (
        <Foreground
          key={index}
          side={side}
          t={t}
          box={{
            left: halfWidth * index,
            top: Math.round(skyHeight * 0.34),
            width: halfWidth,
            height: Math.round(skyHeight * 0.6),
            frame,
          }}
        />
      ))}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          left: 0,
          top: 0,
          width: frame.width,
          paddingTop: t.padTop,
        }}
      >
        <Grid
          t={t}
          column={column}
          left={
            <Name
              side={left}
              t={t}
              mirrored={false}
              size={nameSize(left.city)}
              width={sideWidth}
            />
          }
          center={null}
          right={
            <Name
              side={right}
              t={t}
              mirrored
              size={nameSize(right.city)}
              width={sideWidth}
            />
          }
        />

        <div style={{ display: "flex", marginTop: t.headGap }}>
          <Grid
            t={t}
            column={column}
            height={t.temperature}
            left={
              <div
                style={{
                  fontSize: t.temperature,
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1,
                }}
              >
                {`${Math.floor(left.temperature)}°`}
              </div>
            }
            center={
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: t.pillWidth,
                  height: t.pillHeight,
                  borderRadius: Math.round(t.pillHeight / 2),
                  backgroundColor: "rgba(13,10,34,0.82)",
                  border: `${Math.max(2, Math.round(t.accent / 2))}px solid rgba(255,255,255,0.22)`,
                  fontSize: t.delta,
                  fontWeight: 700,
                  color:
                    delta.warm === "right"
                      ? WARM
                      : delta.warm === "left"
                        ? COOL
                        : "rgba(255,255,255,0.7)",
                }}
              >
                {delta.warm
                  ? `${delta.warm === "left" ? "←" : ""}${delta.degrees}°${delta.warm === "right" ? "→" : ""}`
                  : "="}
              </div>
            }
            right={
              <div
                style={{
                  fontSize: t.temperature,
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1,
                }}
              >
                {`${Math.floor(right.temperature)}°`}
              </div>
            }
          />
        </div>

        <div style={{ display: "flex", marginTop: t.stateGap }}>
          <Grid
            t={t}
            column={column}
            left={
              <State
                side={left}
                t={t}
                mirrored={false}
                showTime={showTime}
                width={stateBox(left.state)}
              />
            }
            center={null}
            right={
              <State
                side={right}
                t={t}
                mirrored
                showTime={showTime}
                width={stateBox(right.state)}
              />
            }
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          left: 0,
          bottom: 0,
          width: frame.width,
          height: band,
          paddingBottom: bandPad,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingTop: t.rowsGap,
            paddingLeft: t.padSide,
            paddingRight: t.padSide,
            fontSize: heroSize,
            color: alarm ? WARM : "#ffffff",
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
            flexDirection: "column",
            flex: 1,
            justifyContent: "center",
          }}
        >
          {rows.map((row) => (
            <Grid
              key={row.label}
              t={t}
              column={column}
              height={t.rowHeight}
              left={<Value text={row.left} t={t} notable={row.notable} />}
              center={
                <div
                  style={{
                    fontSize: t.rowLabel,
                    letterSpacing: Math.round(t.track / 2),
                    color: row.notable
                      ? "rgba(255,255,255,0.6)"
                      : "rgba(255,255,255,0.34)",
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  {row.label}
                </div>
              }
              right={<Value text={row.right} t={t} notable={row.notable} />}
            />
          ))}
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: Math.round(t.captionGap / 2),
            paddingLeft: t.padSide,
            paddingRight: t.padSide,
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
              gap: t.captionGap,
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
