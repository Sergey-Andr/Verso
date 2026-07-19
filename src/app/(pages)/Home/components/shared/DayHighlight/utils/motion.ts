import type { Variants } from "framer-motion";

export const EASE = "easeOut";
export const EASE_EXIT = "easeIn";

export const DUR_ENTER = 0.2;
export const ENTER_STAGGER = 0.05;

export const DUR_EXIT = DUR_ENTER / 2;
export const EXIT_STAGGER = ENTER_STAGGER / 2;

export const EXIT_TOTAL = EXIT_STAGGER + DUR_EXIT;

export const fadeSlide: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: DUR_ENTER, ease: EASE } },
  exit: {
    opacity: 0,
    y: -10,
    transition: { duration: DUR_EXIT, ease: EASE_EXIT },
  },
};

export const clusterVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      delayChildren: EXIT_TOTAL,
      staggerChildren: ENTER_STAGGER,
    },
  },
  exit: {
    transition: {
      staggerChildren: EXIT_STAGGER,
      when: "afterChildren",
    },
  },
};

export const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: ENTER_STAGGER } },
  exit: {
    transition: {
      staggerChildren: EXIT_STAGGER,
      when: "afterChildren",
    },
  },
};
