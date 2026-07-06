"use client";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getStoredData, setStoredData } from "@/utils/store";

export const DISPLAY_FX_STORE = "display-fx";

export const FX_DEFAULTS = { saturation: 100, contrast: 100 };
export const FX_LIMITS = {
  saturation: { min: 80, max: 120 },
  contrast: { min: 90, max: 115 },
};

export type DisplayFx = typeof FX_DEFAULTS;

type DisplayFxContextValue = {
  fx: DisplayFx;
  setFx: (patch: Partial<DisplayFx>) => void;
  reset: () => void;
  isNeutral: boolean;
};

const DisplayFxContext = createContext<DisplayFxContextValue | null>(null);

const isNeutralFx = (fx: DisplayFx) =>
  fx.saturation === FX_DEFAULTS.saturation &&
  fx.contrast === FX_DEFAULTS.contrast;

const autoLayerActive = () =>
  window.matchMedia("(color-gamut: p3)").matches ||
  window.matchMedia("(prefers-contrast: more)").matches;

const applyToRoot = (fx: DisplayFx) => {
  const root = document.documentElement;
  root.style.setProperty("--fx-sat-user", String(fx.saturation / 100));
  root.style.setProperty("--fx-con-user", String(fx.contrast / 100));

  if (isNeutralFx(fx) && !autoLayerActive()) {
    root.removeAttribute("data-display-fx");
  } else {
    root.setAttribute("data-display-fx", "");
  }
};

const sanitize = (raw: unknown): DisplayFx => {
  const src = (raw ?? {}) as Partial<DisplayFx>;
  const pick = (key: keyof DisplayFx) => {
    const v = Number(src[key]);
    if (!Number.isFinite(v)) return FX_DEFAULTS[key];
    return Math.min(FX_LIMITS[key].max, Math.max(FX_LIMITS[key].min, v));
  };
  return { saturation: pick("saturation"), contrast: pick("contrast") };
};

export const DisplayFxProvider = ({ children }: { children: ReactNode }) => {
  const [fx, setFxState] = useState<DisplayFx>(FX_DEFAULTS);

  useEffect(() => {
    const stored = sanitize(getStoredData(DISPLAY_FX_STORE));
    setFxState(stored);
    applyToRoot(stored);
  }, []);

  const setFx = useCallback((patch: Partial<DisplayFx>) => {
    setFxState((prev) => {
      const next = sanitize({ ...prev, ...patch });
      setStoredData(DISPLAY_FX_STORE, next);
      applyToRoot(next);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setFxState(FX_DEFAULTS);
    setStoredData(DISPLAY_FX_STORE, FX_DEFAULTS);
    applyToRoot(FX_DEFAULTS);
  }, []);

  return (
    <DisplayFxContext.Provider
      value={{ fx, setFx, reset, isNeutral: isNeutralFx(fx) }}
    >
      {children}
    </DisplayFxContext.Provider>
  );
};

export const useDisplayFx = (): DisplayFxContextValue => {
  const ctx = useContext(DisplayFxContext);
  if (!ctx)
    throw new Error("useDisplayFx must be used within DisplayFxProvider");
  return ctx;
};
