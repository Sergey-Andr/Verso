import { motion } from "framer-motion";
import cx from "clsx";
import {
  DUR_EXIT,
  EASE_EXIT,
} from "@/app/(pages)/Home/components/shared/DayHighlight/utils/motion";

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 14,
  },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" } },
  exit: {
    opacity: 0,
    y: -10,
    transition: {
      duration: DUR_EXIT,
      ease: EASE_EXIT,
    },
  },
  hover: { y: -2, transition: { duration: 0.2, ease: "easeInOut" } },
};

export function MetricCard({
  children,
  className,
  onClick,
  selectLabel,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  selectLabel?: string;
}) {
  const clickable = typeof onClick === "function";
  return (
    <motion.li
      //@ts-ignore
      variants={cardVariants}
      whileHover={clickable ? "hover" : undefined}
      whileTap={clickable ? { scale: 0.97 } : undefined}
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? selectLabel : undefined}
      onKeyDown={
        clickable
          ? (e: React.KeyboardEvent<HTMLLIElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick!();
              }
            }
          : undefined
      }
      className={cx(
        "group relative flex h-[132px] w-full flex-col p-4",
        clickable && "cursor-pointer select-none",
        className,
      )}
    >
      {children}
      {clickable && (
        <span
          aria-hidden
          className="absolute top-3 right-4 text-xl leading-none text-white/40 duration-200 group-hover:translate-x-0.5 group-hover:text-white/80"
        >
          ›
        </span>
      )}
      <div
        className={cx(
          "surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl",
          clickable &&
            "duration-200 group-hover:border-[rgba(179,151,253,.38)]",
        )}
      />
    </motion.li>
  );
}
