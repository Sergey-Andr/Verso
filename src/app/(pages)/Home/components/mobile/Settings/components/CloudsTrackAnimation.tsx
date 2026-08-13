"use client";

import React from "react";
import Image from "next/image";
import cx from "clsx";
import {
  CLOUD_HEIGHT,
  CLOUD_SOURCE,
  CLOUD_WIDTH,
  CLOUDS,
} from "@/utils/clouds";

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
                src={CLOUD_SOURCE}
                alt=""
                aria-hidden
                width={CLOUD_WIDTH}
                height={CLOUD_HEIGHT}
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
