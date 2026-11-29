"use client";
import { useCallback, useEffect, useState } from "react";

export type LinkState = "idle" | "busy" | "shared" | "copied" | "failed";

export const useInviteLink = (url: string | null, prefersShare: boolean) => {
  const [state, setState] = useState<LinkState>("idle");

  useEffect(() => {
    setState("idle");
  }, [url]);

  const copy = useCallback((value: string) => {
    if (!navigator.clipboard?.writeText) {
      setState("failed");
      return;
    }
    navigator.clipboard
      .writeText(value)
      .then(() => setState("copied"))
      .catch(() => setState("failed"));
  }, []);

  const takeAway = useCallback(() => {
    if (!url) return;

    if (prefersShare && typeof navigator.share === "function") {
      setState("busy");
      navigator
        .share({ url })
        .then(() => setState("shared"))
        .catch((error) => {
          if ((error as Error)?.name === "AbortError") setState("idle");
          else copy(url);
        });
      return;
    }

    copy(url);
  }, [url, prefersShare, copy]);

  return { state, takeAway };
};
