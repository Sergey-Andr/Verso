"use client";
import React from "react";
import Image from "next/image";
import {
  Backdrop,
  backdropMarks,
  cloudBlur,
  cloudHeight,
  driftSeconds,
  glowLayer,
  markOpacity,
} from "@/app/(components)/Compare/backdrop";

type PanelBackdropProps = {
  backdrop: Backdrop;
  windSpeed: number;
  mirrored: boolean;
};

const PanelBackdrop = ({
  backdrop,
  windSpeed,
  mirrored,
}: PanelBackdropProps) => {
  if (backdrop.kind === "glow") {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{ backgroundImage: glowLayer(backdrop, mirrored) }}
      />
    );
  }

  const marks = backdropMarks(backdrop);

  if (backdrop.kind === "stars") {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {marks.map((mark, index) => (
          <span
            key={index}
            className="scene-star absolute block rounded-full"
            style={{
              left: `${mark.x * 100}%`,
              top: `${mark.y * 100}%`,
              width: `${mark.size * 100}%`,
              aspectRatio: "1",
              backgroundColor: backdrop.color,
              opacity: markOpacity(backdrop, mark),
              animationDuration: `${(3 + mark.phase * 4).toFixed(1)}s`,
              animationDelay: `-${(mark.phase * 5).toFixed(1)}s`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      style={{ containerType: "inline-size", contain: "paint" }}
    >
      {marks.map((mark, index) => {
        const drift = driftSeconds(backdrop, windSpeed, mark);
        const blur = cloudBlur(mark);

        return (
          <div
            key={index}
            className="scene-cloud absolute left-0 will-change-transform"
            style={{
              top: `${mark.y * 100}%`,
              width: `${mark.size * 100}%`,
              opacity: markOpacity(backdrop, mark),
              zIndex: Math.round(mark.depth * 100),
              animationDuration: `${drift}s`,
              animationDelay: `-${(mark.phase * drift).toFixed(1)}s`,
            }}
          >
            <div
              className="scene-cloud-bob"
              style={
                {
                  ["--cloud-bob"]: `${(3 + mark.depth * 6).toFixed(1)}px`,
                  animationDuration: `${(4 + mark.phase * 5).toFixed(1)}s`,
                  animationDelay: `-${(mark.phase * 9).toFixed(1)}s`,
                  filter: blur ? `blur(${blur}px)` : undefined,
                } as React.CSSProperties
              }
            >
              {backdrop.kind === "fog" ? (
                <div
                  className="rounded-full"
                  style={{
                    aspectRatio: `${(14 - mark.depth * 5).toFixed(1)} / 1`,
                    backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${backdrop.color} 45%, rgba(255,255,255,0) 100%)`,
                  }}
                />
              ) : (
                <Image
                  src="/weather/2.png"
                  alt=""
                  aria-hidden
                  width={117}
                  height={cloudHeight(117)}
                  sizes="30vw"
                  loading="lazy"
                  className="h-auto w-full"
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PanelBackdrop;
