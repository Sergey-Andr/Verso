import React from "react";
import { Side } from "@/app/(components)/Compare/utils/compareModel";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { RoleCategory } from "@/app/(components)/MyCities/types";
import { COMPARE_FRAME } from "@/app/(components)/Compare/frame";
import { STORM_CODES, skyGradient } from "@/app/(components)/Compare/sky";
import { weatherIconCorrection } from "@/utils/getWeatherIcon";
import { getPrecipitation } from "@/app/(pages)/Home/components/mobile/MainWeatherDisplay/features/getPrecipitation";
import type { Backdrop } from "@/app/(components)/Compare/backdrop";
import {
  backdropMarks,
  glowLayer,
  markOpacity,
  resolveBackdrop,
  SCENE_CLOUD_SCALE,
  sceneCloudLeft,
  sceneCloudTop,
  sceneFogTop,
} from "@/app/(components)/Compare/backdrop";
import { CLOUD_HEIGHT, CLOUD_POOL, CLOUD_WIDTH } from "@/utils/clouds";

export type SceneSide = {
  city: string;
  caption: string;
  captionIcon?: RoleCategory;
  temperature: number;
  state: string;
  icon: string;
  iconRatio: number;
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
  cloud: string;
  delta: { warm: Side | null; degrees: number };
};

const HOUSE_RATIO = 780 / 726;
const BRAND_STRIP =
  "linear-gradient(90deg, #4b6bd6 0%, #a35ce8 45%, #e05fb8 100%)";
const WARM = "#f7b56b";
const COOL = "#7cc5f5";

export const isAlarming = (left: SceneSide, right: SceneSide): boolean =>
  STORM_CODES.has(left.weatherCode) || STORM_CODES.has(right.weatherCode);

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

const RAIN_MARKS = speck(7, 22);
const SNOW_MARKS = speck(23, 20);
const HAIL_MARKS = speck(41, 12);

const TOKENS = {
  pad: 34,
  gutter: 22,
  radius: 34,
  name: 48,
  caption: 40,
  chipPad: 21,
  chipGap: 14,
  temperature: 124,
  icon: 132,
  sun: 66,
  state: 44,
  stateGap: 18,
  bandSpace: 52,
  phrase: 56,
  phraseLong: 72,
  phraseSmall: 48,
  meta: 40,
  logo: 52,
  accent: 7,
  pill: 72,
  delta: 44,
  speck: 7,
};

type Tokens = typeof TOKENS;

const GLYPH_WIDTH = 0.53;

const lineCount = (text: string, size: number, width: number): number => {
  const limit = width / (size * GLYPH_WIDTH);
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = used === 0 ? word.length : used + 1 + word.length;
    if (used === 0 || next <= limit) {
      used = next;
    } else {
      lines += 1;
      used = word.length;
    }
  }
  return lines;
};

const TEXT_SHARE = 0.46;

const Weather = ({
  side,
  t,
  box,
}: {
  side: SceneSide;
  t: Tokens;
  box: { width: number; height: number };
}) => {
  const precip = getPrecipitation(weatherIconCorrection(side.weatherCode).code);
  const take = (
    marks: Array<[number, number]>,
    strength: number | undefined,
  ) => (strength ? marks.slice(0, Math.ceil(marks.length * strength)) : []);

  return (
    <>
      {precip.fog && (
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            top: Math.round(box.height * 0.42),
            width: box.width,
            height: Math.round(box.height * 0.58),
            backgroundImage: `linear-gradient(180deg, rgba(214,222,238,0) 0%, rgba(214,222,238,${(
              precip.fog * 0.34
            ).toFixed(2)}) 55%, rgba(214,222,238,0) 100%)`,
          }}
        />
      )}

      {take(RAIN_MARKS, precip.rain).map(([x, y], index) => (
        <div
          key={`rain-${index}`}
          style={{
            position: "absolute",
            left: Math.round((x / 100) * box.width),
            top: Math.round((y / 100) * box.height),
            width: Math.max(3, Math.round(t.speck / 2)),
            height: t.speck * (index % 4 === 0 ? 9 : 6),
            borderRadius: t.speck,
            backgroundColor: "rgba(255,255,255,0.5)",
            transform: "rotate(14deg)",
          }}
        />
      ))}

      {take(SNOW_MARKS, precip.snow).map(([x, y], index) => {
        const size = index % 3 === 0 ? t.speck * 2 : Math.round(t.speck * 1.3);
        return (
          <div
            key={`snow-${index}`}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round((y / 100) * box.height),
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: "rgba(255,255,255,0.72)",
            }}
          />
        );
      })}

      {take(HAIL_MARKS, precip.hail).map(([x, y], index) => {
        const size = Math.round(t.speck * 1.6);
        return (
          <div
            key={`hail-${index}`}
            style={{
              position: "absolute",
              left: Math.round((x / 100) * box.width),
              top: Math.round((y / 100) * box.height),
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: "rgba(226,240,255,0.85)",
            }}
          />
        );
      })}
    </>
  );
};

const Backdrop = ({
  side,
  cloud,
  box,
}: {
  side: SceneSide;
  cloud: string;
  box: { width: number; height: number };
}) => (
  <>
    {resolveBackdrop(side.weatherCode, side.isNight).map((backdrop, index) => (
      <BackdropLayer key={index} backdrop={backdrop} cloud={cloud} box={box} />
    ))}
  </>
);

const BackdropLayer = ({
  backdrop,
  cloud,
  box,
}: {
  backdrop: Backdrop;
  cloud: string;
  box: { width: number; height: number };
}) => {
  if (backdrop.kind === "glow") {
    return (
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: 0,
          width: box.width,
          height: box.height,
          backgroundImage: glowLayer(backdrop, false),
        }}
      />
    );
  }

  if (backdrop.kind === "stars") {
    return (
      <>
        {backdropMarks(backdrop).map((mark, index) => {
          const size = Math.max(2, Math.round(mark.size * box.width));
          return (
            <div
              key={index}
              style={{
                position: "absolute",
                left: Math.round(mark.x * box.width),
                top: Math.round(mark.y * box.height),
                width: size,
                height: size,
                borderRadius: size,
                backgroundColor: backdrop.color,
                opacity: markOpacity(backdrop.opacity, mark),
              }}
            />
          );
        })}
      </>
    );
  }

  const count = Math.min(CLOUD_POOL.length, backdrop.count);

  return (
    <>
      {CLOUD_POOL.slice(0, count).map((item, index) => {
        const widthPct = item.widthPct * SCENE_CLOUD_SCALE;
        const width = Math.round((widthPct / 100) * box.width);
        const left = Math.round(
          (sceneCloudLeft(item, index, count, widthPct) / 100) * box.width,
        );
        const top = Math.round(
          ((backdrop.kind === "fog"
            ? sceneFogTop(item.topPct)
            : sceneCloudTop(item.topPct)) /
            100) *
            box.height,
        );
        const opacity = Number((item.opacity * backdrop.opacity).toFixed(3));

        if (backdrop.kind === "fog") {
          const height = Math.round(width / 6);
          return (
            <div
              key={item.id}
              style={{
                position: "absolute",
                left,
                top,
                width,
                height,
                borderRadius: height,
                opacity,
                backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${backdrop.color} 45%, rgba(255,255,255,0) 100%)`,
              }}
            />
          );
        }

        return (
          <img
            key={item.id}
            alt=""
            src={cloud}
            width={width}
            height={Math.round((width * CLOUD_HEIGHT) / CLOUD_WIDTH)}
            style={{ position: "absolute", left, top, opacity }}
          />
        );
      })}
    </>
  );
};

const Panel = ({
  side,
  t,
  cloud,
  box,
}: {
  side: SceneSide;
  t: Tokens;
  cloud: string;
  box: { width: number; height: number };
}) => {
  const houseWidth = Math.round(
    Math.min(box.width * 0.78, box.height * 0.92 * HOUSE_RATIO),
  );
  const houseHeight = Math.round(houseWidth / HOUSE_RATIO);
  const ratio = side.iconRatio || 1;
  const slot = t.icon;
  const mainWidth = Math.round(slot * (side.weatherCode === 0 ? 40 / 52 : 1));
  const mainHeight = Math.round(mainWidth / ratio);
  const sunWidth = Math.round(slot * (28 / 52));
  const sunTop = -Math.round(slot * (32 / 208));
  const secondWidth = Math.round(slot * (32 / 52));
  const secondHeight = Math.round(secondWidth / ratio);
  const textWidth = Math.round(box.width * TEXT_SHARE);
  const houseLeft = box.width - houseWidth + Math.round(houseWidth * 0.06);
  const iconLeft = Math.round(
    (textWidth + t.chipPad * 3 + houseLeft) / 2 - slot / 2,
  );
  const scrimWidth = Math.round(box.width * 0.72);
  const nameSize = Math.max(
    Math.round(t.name * 0.55),
    Math.min(
      t.name,
      Math.floor(
        (textWidth - t.chipPad * 2) / (Math.max(side.city.length, 1) * 0.75),
      ),
    ),
  );

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: box.width,
        height: box.height,
        overflow: "hidden",
        borderRadius: t.radius,
        backgroundImage: skyGradient(side.weatherCode, side.isNight),
      }}
    >
      <Backdrop side={side} cloud={cloud} box={box} />

      <Weather side={side} t={t} box={box} />

      <img
        alt=""
        src={side.house}
        width={houseWidth}
        height={houseHeight}
        style={{
          position: "absolute",
          top: box.height - houseHeight + Math.round(box.height * 0.06),
          left: houseLeft,
        }}
      />

      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: scrimWidth,
          height: box.height,
          backgroundImage: `linear-gradient(90deg, rgba(6,4,20,0.68) 0%, rgba(6,4,20,0.42) 58%, rgba(6,4,20,0) 100%)`,
        }}
      />

      <div
        style={{
          display: "flex",
          position: "absolute",
          top: Math.max(Math.round(box.height * 0.05), t.pill),
          left: iconLeft,
          width: slot,
          height: mainHeight,
        }}
      >
        {side.weatherCode === 3 && (
          <img
            alt=""
            src={side.icon}
            width={secondWidth}
            height={secondHeight}
            style={{
              position: "absolute",
              top: secondHeight,
              left: slot - secondWidth - Math.round(secondWidth * (16 / 12)),
              opacity: 0.85,
            }}
          />
        )}
        {side.iconSun && (
          <img
            alt=""
            src={side.iconSun}
            width={sunWidth}
            height={sunWidth}
            style={{ position: "absolute", top: sunTop, right: 0 }}
          />
        )}
        <img
          alt=""
          src={side.icon}
          width={mainWidth}
          height={mainHeight}
          style={{ position: "absolute", top: 0, right: 0 }}
        />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: 0,
          left: 0,
          width: textWidth + t.chipPad * 3,
          height: box.height,
          padding: t.chipPad * 1.5,
          justifyContent: "flex-end",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: t.chipGap,
            maxWidth: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: `${Math.round(t.chipPad / 2)}px ${t.chipPad}px`,
              borderRadius: t.name,
              backgroundColor: "rgba(6,4,20,0.34)",
              border: "2px solid rgba(255,255,255,0.2)",
              flexShrink: 0,
              maxWidth: textWidth,
              fontSize: nameSize,
              fontWeight: 700,
              color: "#ffffff",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {side.city}
          </div>
          {side.caption && (
            <div
              style={{
                display: "flex",
                padding: `${Math.round(t.chipPad / 2)}px ${t.chipPad}px`,
                borderRadius: t.caption,
                flexShrink: 0,
                backgroundColor: "rgba(255,255,255,0.1)",
                border: "2px solid rgba(255,255,255,0.15)",
                fontSize: t.caption,
                color: "rgba(255,255,255,0.8)",
                whiteSpace: "nowrap",
                alignItems: "center",
                gap: Math.round(t.chipGap / 2),
                flexDirection: "row",
              }}
            >
              {side.captionIcon && (
                <CategoryIcon
                  category={side.captionIcon}
                  size={t.caption}
                  color="rgba(255,255,255,0.8)"
                />
              )}
              {side.caption}
            </div>
          )}
        </div>

        <div
          style={{
            marginTop: t.stateGap,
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
            marginTop: Math.round(t.stateGap / 2),
            maxWidth: textWidth,
            fontSize: t.state,
            lineHeight: 1.2,
            color: "rgba(255,255,255,0.8)",
            textAlign: "left",
          }}
        >
          {side.state}
        </div>
      </div>
    </div>
  );
};

export const sceneLayout = (hero: string) => {
  const t = TOKENS;
  const frame = COMPARE_FRAME;
  const heroSize = hero.length > t.phraseLong ? t.phraseSmall : t.phrase;
  const heroLines = lineCount(hero, heroSize, frame.width - t.pad * 2);
  const band =
    heroLines * Math.round(heroSize * 1.3) +
    t.bandSpace +
    t.logo +
    Math.round(t.pad / 2);
  const stageHeight = frame.height - band - t.pad;
  const panel = {
    width: frame.width - t.pad * 2,
    height: Math.round((stageHeight - t.gutter) / 2),
  };
  const labels =
    t.chipPad * 3 +
    Math.round(t.name * 1.21) +
    t.chipPad +
    t.stateGap +
    t.temperature +
    Math.round(t.stateGap / 2) +
    Math.round(t.state * 1.2);

  return { heroSize, heroLines, band, panel, labels };
};

const CompareScene = ({
  left,
  right,
  hero,
  date,
  logo,
  cloud,
  delta,
}: SceneProps) => {
  const t = TOKENS;
  const frame = COMPARE_FRAME;
  const alarm = isAlarming(left, right);
  const { heroSize, panel } = sceneLayout(hero);

  const pillLabel = delta.warm
    ? `${delta.warm === "left" ? "↑" : "↓"}${delta.degrees}°`
    : "=";
  const pillWidth = Math.max(
    t.pill,
    Math.round(pillLabel.length * t.delta * 0.62) + t.chipPad * 2,
  );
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
          flexDirection: "column",
          gap: t.gutter,
          padding: `${t.pad}px ${t.pad}px 0`,
        }}
      >
        <Panel side={left} t={t} cloud={cloud} box={panel} />
        <Panel side={right} t={t} cloud={cloud} box={panel} />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: `0 ${t.pad}px ${Math.round(t.pad / 2)}px`,
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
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
            width: "100%",
            alignItems: "center",
            justifyContent: "space-between",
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
            style={{ display: "flex", alignItems: "center", gap: t.chipGap }}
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
                letterSpacing: 2,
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
          alignItems: "center",
          justifyContent: "center",
          top: t.pad + panel.height + Math.round(t.gutter / 2 - t.pill / 2),
          left: Math.round(frame.width / 2 - pillWidth / 2),
          width: pillWidth,
          height: t.pill,
          borderRadius: t.pill,
          backgroundColor: "#0d0a22",
          border: "2px solid rgba(255,255,255,0.25)",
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
        {pillLabel}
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
