export type CompareFrame = { width: number; height: number };

export const COMPARE_FRAME: Record<"horizontal" | "vertical", CompareFrame> = {
  horizontal: { width: 1200, height: 800 },
  vertical: { width: 1080, height: 1350 },
};

export const COMPARE_VIEW_SCALE = 2;

export const compareFrame = (vertical: boolean, scale = 1): CompareFrame => {
  const frame = vertical ? COMPARE_FRAME.vertical : COMPARE_FRAME.horizontal;
  return { width: frame.width * scale, height: frame.height * scale };
};
