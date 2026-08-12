"use client";
import { useCallback, useEffect, useState } from "react";
import { StoredCity } from "@/app/(components)/MyCities/types";

export type ComparePoint = {
  city: StoredCity;
  caption: string;
};

const FILE_NAME = "verso-compare.png";

export type ShareState = "idle" | "busy" | "shared" | "copied" | "failed";

const point = (index: 1 | 2, value: ComparePoint): string[] => [
  `lat${index}=${value.city.lat}`,
  `lon${index}=${value.city.lon}`,
  `city${index}=${encodeURIComponent(value.city.cityLabel)}`,
  `cap${index}=${encodeURIComponent(value.caption)}`,
];

export const compareImageUrl = ({
  left,
  right,
  language,
  vertical,
  scale = 1,
}: {
  left: ComparePoint;
  right: ComparePoint;
  language: string;
  vertical: boolean;
  scale?: number;
}): string =>
  `/api/compare?${[
    `lang=${language}`,
    `v=${vertical ? 1 : 0}`,
    `s=${scale}`,
    ...point(1, left),
    ...point(2, right),
  ].join("&")}`;

export const useCompareImage = (
  url: string | null,
  exportUrl: string | null,
) => {
  const [state, setState] = useState<ShareState>("idle");
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setFailed(false);
    setReady(false);
    setState("idle");
  }, [url]);

  const takeAway = useCallback(async () => {
    if (!exportUrl) return;
    setState("busy");

    try {
      const response = await fetch(exportUrl);
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const file = new File([blob], FILE_NAME, { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        setState("shared");
        return;
      }

      if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setState("copied");
        return;
      }

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = FILE_NAME;
      link.click();
      URL.revokeObjectURL(link.href);
      setState("shared");
    } catch (error) {
      if ((error as Error)?.name === "AbortError") {
        setState("idle");
        return;
      }
      setState("failed");
    }
  }, [exportUrl]);

  return {
    state,
    failed,
    ready,
    onLoad: () => setReady(true),
    onError: () => setFailed(true),
    retry: () => {
      setFailed(false);
      setReady(false);
    },
    takeAway,
  };
};
