"use client";
import React from "react";
import Image from "next/image";
import {
  Backdrop,
  BackdropMark,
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

const COPIES = [0, 1];

const Track = ({
  backdrop,
  marks,
  seconds,
}: {
  backdrop: Backdrop;
  marks: BackdropMark[];
  seconds: number;
}) => {
  if (marks.length === 0) return null;

  return (
    <div
      className="scene-cloud-track absolute inset-y-0 left-0 w-[200%]"
      style={{ animationDuration: `${seconds}s` }}
    >
      {COPIES.map((copy) =>
        marks.map((mark, index) => (
          <span
            key={`${copy}-${index}`}
            className="absolute block"
            style={{
              left: `${mark.x * 50 + copy * 50}%`,
              top: `${mark.y * 100}%`,
              width: `${mark.size * 50}%`,
              opacity: markOpacity(backdrop, mark),
            }}
          >
            <span
              className="scene-cloud-bob block"
              style={
                {
                  ["--cloud-bob"]: `${(2 + mark.depth * 5).toFixed(1)}px`,
                  animationDuration: `${(5 + mark.phase * 5).toFixed(1)}s`,
                  animationDelay: `-${(mark.phase * 9).toFixed(1)}s`,
                } as React.CSSProperties
              }
            >
              {backdrop.kind === "fog" ? (
                <span
                  className="block rounded-full"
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
            </span>
          </span>
        )),
      )}
    </div>
  );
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

  const drift = driftSeconds(backdrop, windSpeed);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      style={{ contain: "paint" }}
    >
      <Track
        backdrop={backdrop}
        marks={marks.filter((mark) => mark.depth < 0.5)}
        seconds={Math.round(drift * 1.7)}
      />
      <Track
        backdrop={backdrop}
        marks={marks.filter((mark) => mark.depth >= 0.5)}
        seconds={drift}
      />
    </div>
  );
};

export default PanelBackdrop;
