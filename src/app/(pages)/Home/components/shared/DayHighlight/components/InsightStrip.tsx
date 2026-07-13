import { motion } from "framer-motion";
import { Insight } from "@/metrics/registry";
import { useTranslation } from "react-i18next";
import { fadeSlide } from "@/app/(pages)/Home/components/shared/DayHighlight/utils/motion";

export function InsightStrip({ insights }: { insights: Insight[] }) {
  const { t } = useTranslation();
  if (!insights.length) return null;
  return (
    <motion.div variants={fadeSlide} className="relative z-10 mb-4 w-full p-3">
      <ul className="grid auto-cols-fr grid-flow-col gap-1">
        {insights.map((insight) => (
          <li
            key={insight.key}
            className="min-w-0 border-l border-white/10 px-1 text-center first:border-l-0"
          >
            <p className="truncate text-[11px] tracking-[0.14em] text-white/55 uppercase">
              {t(`insights.short.${insight.key}`, {
                defaultValue: insight.label,
              })}
            </p>
            <p className="mt-1 text-xl leading-6">{insight.value}</p>
            {insight.caption && (
              <p className="mt-0.5 truncate text-[11px] text-white/50">
                {insight.caption}
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="surface-card absolute top-0 left-0 -z-1 h-full w-full rounded-3xl" />
    </motion.div>
  );
}
