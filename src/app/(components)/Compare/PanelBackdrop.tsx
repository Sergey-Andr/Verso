"use client";
import React from "react";
import Image from "next/image";
import {
  Backdrop,
  backdropMarks,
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
  const drift = driftSeconds(backdrop, windSpeed);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      style={{ containerType: "inline-size", contain: "paint" }}
    >
      {marks.map((mark, index) => {
        const left = `${mark.x * 100}%`;
        const top = `${mark.y * 100}%`;
        const opacity = markOpacity(backdrop, mark);

        if (backdrop.kind === "stars") {
          return (
            <span
              key={index}
              className="scene-star absolute block rounded-full"
              style={{
                left,
                top,
                width: `${mark.size * 100}%`,
                aspectRatio: "1",
                backgroundColor: backdrop.color,
                opacity,
                animationDuration: `${(3 + mark.phase * 4).toFixed(1)}s`,
                animationDelay: `-${(mark.phase * 5).toFixed(1)}s`,
              }}
            />
          );
        }

        if (backdrop.kind === "fog") {
          return (
            <span
              key={index}
              className="scene-cloud absolute block rounded-full"
              style={{
                left: `${mark.x * 18 - 9}%`,
                top,
                width: `${mark.size * 100}%`,
                height: `${6 + mark.depth * 5}%`,
                backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${backdrop.color} 45%, rgba(255,255,255,0) 100%)`,
                opacity,
                animationDuration: `${drift}s`,
                animationDelay: `-${(mark.phase * drift).toFixed(1)}s`,
              }}
            />
          );
        }

        return (
          <span
            key={index}
            className="scene-cloud absolute block"
            style={{
              left,
              top,
              width: `${mark.size * 100}%`,
              opacity,
              animationDuration: `${drift}s`,
              animationDelay: `-${(mark.phase * drift).toFixed(1)}s`,
            }}
          >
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
          </span>
        );
      })}
    </div>
  );
};

export default PanelBackdrop;
