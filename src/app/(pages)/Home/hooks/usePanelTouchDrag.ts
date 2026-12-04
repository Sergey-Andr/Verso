"use client";
import { MotionValue } from "framer-motion";
import { MutableRefObject, RefObject, useEffect, useRef } from "react";
import { clamp } from "@/utils/clamp";

const DIRECTION_LOCK_PX = 6;

type Gesture = {
  x: number;
  y: number;
  panelStart: number;
  mode: "pending" | "drag" | "skip";
};

export const usePanelTouchDrag = ({
  panelRef,
  scrollRef,
  panelY,
  openRef,
  dragStartRef,
  initialY,
  pullUp,
  disabled,
  onRelease,
}: {
  panelRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  panelY: MotionValue<number>;
  openRef: MutableRefObject<boolean>;
  dragStartRef: MutableRefObject<number | null>;
  initialY: number | null;
  pullUp: number;
  disabled: boolean;
  onRelease: () => void;
}) => {
  const releaseRef = useRef(onRelease);
  releaseRef.current = onRelease;

  useEffect(() => {
    const el = panelRef.current;
    if (!el || initialY == null || disabled) return;

    let gesture: Gesture | null = null;

    const canPullPanel = (dx: number, dy: number) => {
      if (Math.abs(dy) <= Math.abs(dx)) return false;
      if (!openRef.current) return true;
      const atTop = (scrollRef.current?.scrollTop ?? 0) <= 0;
      return atTop && dy > 0;
    };

    const onStart = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (e.touches.length !== 1 || target?.closest("[data-panel-handle]")) {
        gesture = null;
        return;
      }
      const t = e.touches[0];
      gesture = {
        x: t.clientX,
        y: t.clientY,
        panelStart: panelY.get(),
        mode: "pending",
      };
    };

    const onMove = (e: TouchEvent) => {
      if (!gesture || gesture.mode === "skip") return;
      const t = e.touches[0];
      const dx = t.clientX - gesture.x;
      const dy = t.clientY - gesture.y;

      if (gesture.mode === "pending") {
        const undecided =
          Math.abs(dx) < DIRECTION_LOCK_PX && Math.abs(dy) < DIRECTION_LOCK_PX;
        if (undecided) {
          if (openRef.current && canPullPanel(dx, dy) && e.cancelable) {
            e.preventDefault();
          }
          return;
        }
        if (!canPullPanel(dx, dy)) {
          gesture.mode = "skip";
          return;
        }
        gesture.mode = "drag";
        panelY.stop();
        dragStartRef.current = gesture.panelStart;
      }

      if (e.cancelable) e.preventDefault();
      panelY.set(clamp(gesture.panelStart + dy, pullUp, initialY));
    };

    const onEnd = () => {
      const dragged = gesture?.mode === "drag";
      gesture = null;
      if (dragged) releaseRef.current();
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [
    panelRef,
    scrollRef,
    panelY,
    openRef,
    dragStartRef,
    initialY,
    pullUp,
    disabled,
  ]);
};
