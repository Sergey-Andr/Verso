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

const STORM = new Set([95, 96, 99]);

export const isAlarming = (left: SceneSide, right: SceneSide): boolean =>
  STORM.has(left.weatherCode) || STORM.has(right.weatherCode);

const Half = ({
  side,
  vertical,
  alarm,
}: {
  side: SceneSide;
  vertical: boolean;
  alarm: boolean;
}) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      flex: 1,
      minWidth: 0,
      borderRadius: 28,
      backgroundImage: sky(side),
      border: "1px solid rgba(255,255,255,0.12)",
      padding: vertical ? "22px 26px 0" : "26px 28px 0",
      position: "relative",
      overflow: "hidden",
    }}
  >
    <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
      <div
        style={{
          fontSize: vertical ? 34 : 32,
          fontWeight: 700,
          color: "#ffffff",
          maxWidth: vertical ? 620 : 300,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {side.city}
      </div>
      {side.caption && (
        <div style={{ fontSize: 22, color: "rgba(255,255,255,0.72)" }}>
          {`· ${side.caption}`}
        </div>
      )}
    </div>

    <div
      style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 8 }}
    >
      <div
        style={{
          fontSize: vertical ? 92 : 84,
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
          width: vertical ? 104 : 96,
          height: vertical ? 104 : 96,
        }}
      >
        {side.iconSun && (
          <img
            alt=""
            src={side.iconSun}
            width={vertical ? 62 : 58}
            height={vertical ? 62 : 58}
            style={{ position: "absolute", top: -6, right: -10 }}
          />
        )}
        <img
          alt=""
          src={side.icon}
          width={vertical ? 104 : 96}
          height={vertical ? 104 : 96}
          style={{ position: "absolute", top: 0, left: 0 }}
        />
      </div>
    </div>

    <div
      style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 2 }}
    >
      <div style={{ fontSize: 26, color: "rgba(255,255,255,0.9)" }}>
        {side.state}
      </div>
      <div style={{ fontSize: 22, color: "rgba(255,255,255,0.6)" }}>
        {side.time}
      </div>
    </div>

    <div style={{ display: "flex", flex: 1 }} />

    <div
      style={{
        display: "flex",
        justifyContent: "center",
        flexShrink: 0,
        opacity: alarm ? 0.5 : 1,
      }}
    >
      <img
        alt=""
        src={side.house}
        width={vertical ? 540 : 420}
        height={vertical ? 294 : 229}
      />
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
  const alarm = isAlarming(left, right);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 26,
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
          gap: 18,
          position: "relative",
        }}
      >
        <Half side={left} vertical={vertical} alarm={alarm} />
        <Half side={right} vertical={vertical} alarm={alarm} />

        {delta.warm && (
          <div
            style={{
              position: "absolute",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              left: vertical ? "50%" : "50%",
              top: "50%",
              transform: "translate(-50%, -50%)",
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: "#151030",
              border: "3px solid rgba(255,255,255,0.16)",
              fontSize: 34,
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
          marginTop: 20,
          fontSize: vertical ? 30 : 28,
          color: alarm ? "#f7b56b" : "rgba(255,255,255,0.92)",
          fontWeight: alarm ? 700 : 400,
          textAlign: "center",
          lineHeight: 1.3,
        }}
      >
        {hero}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 20,
            color: "rgba(255,255,255,0.45)",
          }}
        >
          {date}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img
            alt=""
            src={logo}
            width={34}
            height={34}
            style={{ borderRadius: 17 }}
          />
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "rgba(255,255,255,0.8)",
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
