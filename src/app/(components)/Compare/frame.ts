export type CompareFrame = { width: number; height: number };

export const COMPARE_FRAME: Record<"horizontal" | "vertical", CompareFrame> = {
  horizontal: { width: 1200, height: 630 },
  vertical: { width: 1080, height: 1350 },
};

export const compareFrame = (vertical: boolean): CompareFrame =>
  vertical ? COMPARE_FRAME.vertical : COMPARE_FRAME.horizontal;
