"use client";
import {
  animate,
  MotionValue,
  useDragControls,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { clamp } from "@/utils/clamp";
import {
  DEFAULT_PANEL_METRICS,
  getPanelMetrics,
  PanelMetrics,
} from "@/app/(pages)/Home/constants/mobile";

let cachedSafeTop: number | null = null;
const readSafeAreaTop = (): number => {
  if (cachedSafeTop !== null) return cachedSafeTop;
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;top:env(safe-area-inset-top,0px);height:0;visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  cachedSafeTop = probe.getBoundingClientRect().top;
  probe.remove();
  return cachedSafeTop;
};

const animationInitialization = ({
  panelY,
  initialY,
  pullUp,
  isInitialized,
  isHorizontal,
}: {
  panelY: MotionValue<number>;
  initialY: number;
  pullUp: number;
  isInitialized: boolean;
  isHorizontal: boolean;
}) => {
  const stationaryContentY = useTransform(panelY, (latestY) =>
    isInitialized ? -latestY : 0,
  );

  const backgroundOverlayOpacity = useTransform(
    panelY,
    [pullUp, initialY],
    isInitialized ? [1, 0] : [0, 0],
  );

  const mainWeatherOpacity = useTransform(
    panelY,
    [initialY, initialY * 0.65],
    isInitialized && !isHorizontal ? [1, 0] : [1, 1],
  );

  const mainWeatherDisplay = useTransform(
    mainWeatherOpacity,
    [1, 0],
    ["inline-flex", "none"],
  );
  const panelHeaderOpacity = useTransform(mainWeatherOpacity, [1, 0], [0, 1]);
  const panelHeaderDisplay = useTransform(
    mainWeatherOpacity,
    [1, 0],
    ["none", "flex"],
  );

  const followerY = useSpring(panelY, {
    stiffness: 260,
    damping: 22,
    mass: 0.8,
  });

  const rawLag = useTransform(
    [followerY, panelY],
    ([f, p]: [number, number]) => f - p,
  );

  const panelLagY = useTransform(rawLag, (v) =>
    isInitialized ? clamp(v, -10, 10) : 0,
  );

  const overflowY = useTransform(mainWeatherOpacity, (latestState) =>
    latestState * 100 < 5 ? "scroll" : "hidden",
  );
  const borderRadius = useTransform(mainWeatherOpacity, (latestState) =>
    latestState * 100 < 5 ? "0px" : isHorizontal ? "0px" : "32px",
  );
  const height = useTransform(mainWeatherOpacity, (latestState) =>
    latestState * 100 < 5 ? "48px" : "24px",
  );
  const y = useTransform(mainWeatherOpacity, (latestState) =>
    latestState * 100 < 5 ? "16px" : "64px",
  );

  return {
    stationaryContentY,
    backgroundOverlayOpacity,
    mainWeatherOpacity,
    mainWeatherDisplay,
    panelHeaderOpacity,
    panelHeaderDisplay,
    panelLagY,
    overflowY,
    borderRadius,
    height,
    y,
  };
};

export const useWeatherPanelAnimation = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initialY, setInitialY] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<PanelMetrics>(DEFAULT_PANEL_METRICS);
  const [panelOpen, setPanelOpen] = useState(false);
  const controls = useDragControls();
  const dragStartRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelY = useMotionValue(0);
  const openRef = useRef<boolean>(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { isHorizontal, pullUp } = metrics;

  const animationValues = animationInitialization({
    panelY,
    initialY,
    pullUp,
    isInitialized,
    isHorizontal,
  });

  useLayoutEffect(() => {
    const check = () => {
      const vv = window.visualViewport;
      const innerHeight = vv?.height ?? window.innerHeight;
      const innerWidth = vv?.width ?? window.innerWidth;

      const m = getPanelMetrics(innerHeight, innerWidth, readSafeAreaTop());
      setMetrics(m);

      const root = document.documentElement;
      root.style.setProperty("--pull-up", `${m.pullUp}px`);
      root.style.setProperty("--panel-visible", `${m.visible}px`);

      const calcInitialY =
        innerHeight - (m.isHorizontal ? m.visibleShort : m.visible);

      if (!m.isHorizontal && scrollRef.current) scrollRef.current.scrollTop = 0;
      setInitialY(calcInitialY);
      panelY.set(m.isHorizontal ? m.pullUp : calcInitialY);
      setPanelOpen(
        !m.isHorizontal &&
          m.pullUp < calcInitialY &&
          panelY.get() <= (m.pullUp + calcInitialY) / 2,
      );
    };

    check();
    const onResize = () => check();
    window.addEventListener("resize", onResize, { passive: true });
    window.visualViewport?.addEventListener("resize", onResize, {
      passive: true,
    });

    const ro = new ResizeObserver(onResize);
    ro.observe(document.documentElement);

    const idle = (cb: () => void) =>
      (window.requestIdleCallback || ((fn: any) => setTimeout(fn, 0)))(cb);
    const idleId = idle(() => setIsInitialized(true));

    return () => {
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      ro.disconnect();
      (window.cancelIdleCallback || clearTimeout)(idleId as number);
    };
  }, []);

  useMotionValueEvent(panelY, "change", (y) => {
    if (initialY == null) return;
    const midpoint = pullUp + (initialY - pullUp) / 2;
    const nextOpen = y < midpoint;
    if (nextOpen !== openRef.current) {
      openRef.current = nextOpen;
      setPanelOpen(nextOpen);
    }
  });

  const handleDragEnd = () => {
    if (initialY == null) return;
    const threshold =
      (dragStartRef.current ?? initialY) < pullUp + 10
        ? initialY * 0.15
        : initialY * 0.85;

    animate(panelY, panelY.get() < threshold ? pullUp : initialY, {
      type: "spring",
      bounce: 0.2,
      duration: 0.4,
    });
  };

  const togglePanel = () => {
    if (initialY == null) return;
    const target = panelOpen ? initialY : pullUp;
    animate(panelY, target, { type: "spring", bounce: 0.2, duration: 0.4 });
  };

  const startDrag = (e) => {
    if (isHorizontal) return;
    controls.start(e);
  };

  return {
    isInitialized,
    isHorizontal,
    isPanelReady: initialY !== null,
    panelOpen,
    togglePanel,
    initialY,
    pullUp,
    panelY,
    controls,
    panelRef,
    dragStartRef,
    handleDragEnd,
    startDrag,
    scrollRef,
    ...animationValues,
  };
};
