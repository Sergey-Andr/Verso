import { MetricCard } from "@/app/(pages)/Home/components/shared/DayHighlight/components/MetricCard";
import { Insight } from "@/metrics/registry";
import { CardLabel } from "@/app/(pages)/Home/components/shared/DayHighlight/components/CardLabel";
import { WindCompass } from "@/app/(pages)/Home/components/shared/DayHighlight/components/WindCompass";

export function InsightCard({
  insight,
  className: classes,
}: {
  insight: Insight;
  className?: string;
}) {
  if (insight.key === "direction") {
    const deg = parseInt(insight.value, 10) || 0;
    return (
      <MetricCard className="mb-2">
        <CardLabel className="mb-2">{insight.label}</CardLabel>
        <div className="flex h-full items-center justify-center gap-3">
          <WindCompass deg={deg} />
          <div className="text-left">
            <p className="text-xl leading-6 font-semibold">{insight.value}</p>
            {insight.caption && (
              <p className="text-[11px] leading-4 text-white/60">
                {insight.caption}
              </p>
            )}
          </div>
        </div>
      </MetricCard>
    );
  }
  return (
    <MetricCard className={classes}>
      <CardLabel className="mb-2">{insight.label}</CardLabel>
      <div className="flex h-full flex-col justify-between">
        <p className="text-3xl leading-8">{insight.value}</p>
        {insight.caption && (
          <p className="text-[13px] leading-4 text-white/60">
            {insight.caption}
          </p>
        )}
      </div>
    </MetricCard>
  );
}
