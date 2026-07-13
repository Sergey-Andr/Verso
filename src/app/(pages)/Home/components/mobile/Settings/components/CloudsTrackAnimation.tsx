"use client";

import React from "react";
import Image from "next/image";
import cx from "clsx";

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CLOUD_COUNT = 8;

type Cloud = {
  id: number;
  topPct: number;
  widthPct: number;
  opacity: number;
  driftDuration: number;
  driftDelay: number;
  bobDuration: number;
  bobDelay: number;
  bobAmp: number;
  blur: number;
  z: number;
};

const CLOUDS: Cloud[] = ((): Cloud[] => {
  const rand = mulberry32(20260703);
  const jitter = (amount: number) => (rand() - 0.5) * amount;

  return Array.from({ length: CLOUD_COUNT }, (_, id): Cloud => {
    const depth = rand();
    const driftDuration = clamp(lerp(46, 20, depth) + jitter(8), 16, 60);

    return {
      id,
      topPct: lerp(4, 74, rand()),
      widthPct: clamp(lerp(9, 26, depth) + jitter(4), 7, 30),
      opacity: clamp(lerp(0.28, 0.8, depth) + jitter(0.12), 0.2, 0.85),
      driftDuration,
      driftDelay: -rand() * driftDuration,
      bobDuration: lerp(4, 9, rand()),
      bobDelay: -rand() * 9,
      bobAmp: lerp(3, 9, depth) + Math.abs(jitter(2)),
      blur: depth < 0.28 ? lerp(1.4, 0.4, depth / 0.28) : 0,
      z: Math.round(depth * 100),
    };
  });
})();

const CloudsTrackAnimation = ({
  isSettingsOpen,
  shouldShiftAnimation,
}: {
  isSettingsOpen: boolean;
  shouldShiftAnimation: boolean;
}) => {
  const playState: React.CSSProperties["animationPlayState"] = isSettingsOpen
    ? "running"
    : "paused";

  return (
    <div
      className={cx(
        "z-50 -ml-6 w-[calc(100%+3rem)] overflow-hidden select-none",
        shouldShiftAnimation
          ? "absolute inset-0 h-[calc(100%+1.5rem)]"
          : "relative h-full",
      )}
      aria-hidden="true"
      style={{
        contentVisibility: "auto",
        contain: "paint",
        containerType: "inline-size",
      }}
    >
      <div
        className="relative h-full w-full"
        style={{
          transform: shouldShiftAnimation ? "translateY(7%)" : undefined,
        }}
      >
        {CLOUDS.map((cloud) => (
          <div
            key={cloud.id}
            className="settings-cloud absolute top-0 left-0 will-change-transform"
            style={{
              top: `${cloud.topPct}%`,
              width: `${cloud.widthPct}%`,
              opacity: cloud.opacity,
              zIndex: cloud.z,
              animationDuration: `${cloud.driftDuration}s`,
              animationDelay: `${cloud.driftDelay}s`,
              animationPlayState: playState,
            }}
          >
            <div
              className="settings-cloud-bob"
              style={
                {
                  ["--cloud-bob"]: `${cloud.bobAmp}px`,
                  animationDuration: `${cloud.bobDuration}s`,
                  animationDelay: `${cloud.bobDelay}s`,
                  animationPlayState: playState,
                  filter: cloud.blur ? `blur(${cloud.blur}px)` : undefined,
                } as React.CSSProperties
              }
            >
              <Image
                src="/weather/2.png"
                alt=""
                aria-hidden
                width={117}
                height={77}
                sizes="(max-width: 768px) 30vw, 12vw"
                loading="lazy"
                className="h-auto w-full"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CloudsTrackAnimation;
