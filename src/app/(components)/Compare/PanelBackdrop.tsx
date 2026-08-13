"use client";
import React from "react";
import Image from "next/image";
import {
  Backdrop,
  backdropMarks,
  COMPARE_GAP_PX,
  FOG_ASPECT,
  glowLayer,
  markOpacity,
  PanelSpan,
  SCENE_CLOUD_SCALE,
  sceneCloudTop,
  sceneFogTop,
  spanCount,
} from "@/app/(components)/Compare/backdrop";
import {
  CLOUD_HEIGHT,
  CLOUD_POOL,
  CLOUD_SOURCE,
  CLOUD_WIDTH,
} from "@/utils/clouds";

type PanelBackdropProps = {
  layers: Backdrop[];
  mirrored: boolean;
  span: PanelSpan | null;
};

const PanelBackdrop = ({ layers, mirrored, span }: PanelBackdropProps) => (
  <>
    {layers.map((backdrop, index) => (
      <BackdropLayer
        key={index}
        backdrop={backdrop}
        mirrored={mirrored}
        span={span}
      />
    ))}
  </>
);

const BackdropLayer = ({
  backdrop,
  mirrored,
  span,
}: {
  backdrop: Backdrop;
  mirrored: boolean;
  span: PanelSpan | null;
}) => {
  if (backdrop.kind === "glow") {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{ backgroundImage: glowLayer(backdrop, mirrored) }}
      />
    );
  }

  if (backdrop.kind === "stars") {
    return (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {backdropMarks(backdrop).map((mark, index) => (
          <span
            key={index}
            className="scene-star absolute block rounded-full"
            style={{
              left: `${mark.x * 100}%`,
              top: `${mark.y * 100}%`,
              width: `${mark.size * 100}%`,
              aspectRatio: "1",
              backgroundColor: backdrop.color,
              opacity: markOpacity(backdrop.opacity, mark),
              animationDuration: `${(3 + mark.phase * 4).toFixed(1)}s`,
              animationDelay: `-${(mark.phase * 5).toFixed(1)}s`,
            }}
          />
        ))}
      </div>
    );
  }

  const stretch = span ? 2 : 1;
  const count = spanCount(backdrop.count, span);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 z-0 overflow-hidden select-none"
      style={{
        left: span === "right" ? `calc(-100% - ${COMPARE_GAP_PX}px)` : 0,
        width: span ? `calc(200% + ${COMPARE_GAP_PX}px)` : "100%",
        contentVisibility: "auto",
        contain: "paint",
        containerType: "inline-size",
      }}
    >
      {CLOUD_POOL.slice(0, count).map((cloud) => (
        <div
          key={cloud.id}
          className="settings-cloud absolute top-0 left-0 will-change-transform"
          style={{
            top: `${
              backdrop.kind === "fog"
                ? sceneFogTop(cloud.topPct)
                : sceneCloudTop(cloud.topPct)
            }%`,
            width: `${(cloud.widthPct * SCENE_CLOUD_SCALE) / stretch}%`,
            opacity: cloud.opacity * backdrop.opacity,
            zIndex: cloud.z,
            animationDuration: `${cloud.driftDuration * stretch}s`,
            animationDelay: `${cloud.driftDelay * stretch}s`,
          }}
        >
          <div
            className="settings-cloud-bob"
            style={
              {
                ["--cloud-bob"]: `${cloud.bobAmp}px`,
                animationDuration: `${cloud.bobDuration}s`,
                animationDelay: `${cloud.bobDelay}s`,
                filter: cloud.blur ? `blur(${cloud.blur}px)` : undefined,
              } as React.CSSProperties
            }
          >
            {backdrop.kind === "fog" ? (
              <div
                className="rounded-full"
                style={{
                  aspectRatio: FOG_ASPECT,
                  backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${backdrop.color} 45%, rgba(255,255,255,0) 100%)`,
                }}
              />
            ) : (
              <Image
                src={CLOUD_SOURCE}
                alt=""
                aria-hidden
                width={CLOUD_WIDTH}
                height={CLOUD_HEIGHT}
                sizes="30vw"
                loading="lazy"
                className="h-auto w-full"
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PanelBackdrop;
