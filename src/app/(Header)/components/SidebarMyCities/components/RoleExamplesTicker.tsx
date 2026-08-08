"use client";
import React, { useEffect, useMemo, useState } from "react";

const TICK_MS = 55;
const PAUSE_TICKS = 18;

type RoleExamplesTickerProps = {
  examples: string[];
  cityLabel: string;
};

const RoleExamplesTicker = ({
  examples,
  cityLabel,
}: RoleExamplesTickerProps) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const { text, longest } = useMemo(() => {
    const longest = examples.reduce(
      (winner, example) => (example.length > winner.length ? example : winner),
      "",
    );
    const spans = examples.map((example) => example.length + PAUSE_TICKS);
    const total = spans.reduce((sum, span) => sum + span, 0);
    if (!total) return { text: "", longest };

    let position = tick % total;
    let index = 0;
    while (index < spans.length - 1 && position >= spans[index]) {
      position -= spans[index];
      index += 1;
    }

    const current = examples[index];
    return { text: current.slice(0, Math.min(position, current.length)), longest };
  }, [examples, tick]);

  return (
    <div
      aria-hidden
      className="mb-5 rounded-2xl border border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.45)] px-3 py-2.5"
    >
      <span className="block truncate text-sm leading-4 text-white">
        {cityLabel}
      </span>
      <span className="relative mt-1 block text-[11px] leading-3.5 text-soft-purple">
        <span className="invisible">{longest}</span>
        <span className="absolute inset-0 whitespace-nowrap">
          {text}
          <span className="animate-pulse">▌</span>
        </span>
      </span>
    </div>
  );
};

export default RoleExamplesTicker;
