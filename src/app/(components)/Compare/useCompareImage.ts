"use client";
import { useCallback, useEffect, useState } from "react";
import { StoredCity } from "@/app/(components)/MyCities/types";

export type PointWeather = {
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  isNight: boolean;
  slot: number;
  signature: string | null;
};

export type ComparePoint = {
  city: StoredCity;
  caption: string;
  weather: PointWeather | null;
};

const FILE_NAME = "verso-compare.png";

export type ShareState = "idle" | "busy" | "shared" | "copied" | "failed";

const point = (index: 1 | 2, value: ComparePoint): string[] => {
  const parts = [
    `lat${index}=${value.city.lat}`,
    `lon${index}=${value.city.lon}`,
    `city${index}=${encodeURIComponent(value.city.cityLabel)}`,
    `cap${index}=${encodeURIComponent(value.caption)}`,
    ...(value.city.role ? [`cat${index}=${value.city.role.category}`] : []),
  ];

  if (!value.weather?.signature) return parts;

  return [
    ...parts,
    `t${index}=${value.weather.temperature.toFixed(1)}`,
    `c${index}=${value.weather.weatherCode}`,
    `w${index}=${value.weather.windSpeed.toFixed(1)}`,
    `n${index}=${value.weather.isNight ? 1 : 0}`,
    `sl${index}=${value.weather.slot}`,
    `sg${index}=${value.weather.signature}`,
  ];
};

export const compareImageUrl = ({
  left,
  right,
  language,
  vertical,
}: {
  left: ComparePoint;
  right: ComparePoint;
  language: string;
  vertical: boolean;
}): string =>
  `/api/compare?${[
    `lang=${language}`,
    `v=${vertical ? 1 : 0}`,
    ...point(1, left),
    ...point(2, right),
  ].join("&")}`;

const loadImage = async (source: string): Promise<Blob> => {
  const response = await fetch(source);
  if (!response.ok) throw new Error(String(response.status));
  return response.blob();
};

const save = (blob: Blob) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = FILE_NAME;
  link.click();
  URL.revokeObjectURL(link.href);
};

export const useCompareImage = (
  exportUrl: string | null,
  prefersShare: boolean,
) => {
  const [state, setState] = useState<ShareState>("idle");

  useEffect(() => {
    setState("idle");
  }, [exportUrl]);

  const takeAway = useCallback(() => {
    if (!exportUrl) return;
    setState("busy");

    const rescue = (blob?: Blob) => {
      if (!blob) {
        setState("failed");
        return;
      }
      save(blob);
      setState("shared");
    };

    if (prefersShare) {
      loadImage(exportUrl)
        .then(async (blob) => {
          const file = new File([blob], FILE_NAME, { type: "image/png" });
          if (!navigator.canShare?.({ files: [file] })) {
            rescue(blob);
            return;
          }
          try {
            await navigator.share({ files: [file] });
            setState("shared");
          } catch (error) {
            if ((error as Error)?.name === "AbortError") setState("idle");
            else rescue(blob);
          }
        })
        .catch(() => setState("failed"));
      return;
    }

    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
      loadImage(exportUrl)
        .then(rescue)
        .catch(() => setState("failed"));
      return;
    }

    const pending = loadImage(exportUrl);
    navigator.clipboard
      .write([new ClipboardItem({ "image/png": pending })])
      .then(() => setState("copied"))
      .catch(() => {
        pending.then(rescue).catch(() => setState("failed"));
      });
  }, [exportUrl, prefersShare]);

  return { state, takeAway };
};
