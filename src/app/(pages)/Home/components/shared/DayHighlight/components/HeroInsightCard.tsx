import { Insight } from "@/metrics/registry";
import { MetricCard } from "@/app/(pages)/Home/components/shared/DayHighlight/components/MetricCard";
import { CardLabel } from "@/app/(pages)/Home/components/shared/DayHighlight/components/CardLabel";

export function HeroInsightCard({
  insight,
  className: classes,
  custom,
}: {
  insight: Insight;
  className?: string;
  custom?: number;
}) {
  return (
    <MetricCard custom={custom} className={`col-span-full` + " " + classes}>
      <div className="flex h-full w-full items-center justify-between gap-3">
        <div className="min-w-0">
          <CardLabel>{insight.label}</CardLabel>
          {insight.caption && (
            <p className="mt-1.5 text-[13px] leading-4 text-white/60">
              {insight.caption}
            </p>
          )}
        </div>
        <p className="shrink-0 text-3xl leading-8">{insight.value}</p>
      </div>
    </MetricCard>
  );
}
