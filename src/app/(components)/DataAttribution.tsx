"use client";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import cx from "clsx";
import { toLanguage } from "@/constants/i18n";
import { policyPath } from "@/middleware/localePath";
import {
  WEATHER_DATA_LICENSE_URL,
  WEATHER_DATA_URL,
} from "@/app/policy/constants";

export default function DataAttribution({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const link = "underline decoration-white/40 underline-offset-2 hover:text-white";

  return (
    <p className={cx("text-xs text-white/60", className)}>
      <Trans
        i18nKey="attribution.weather"
        components={[
          <a
            key="source"
            href={WEATHER_DATA_URL}
            target="_blank"
            rel="noopener"
            className={link}
          />,
          <a
            key="license"
            href={WEATHER_DATA_LICENSE_URL}
            target="_blank"
            rel="noopener license"
            className={link}
          />,
          <a
            key="changes"
            href={`${policyPath(toLanguage(i18n.language))}#data-sources`}
            className={link}
          />,
        ]}
      />
    </p>
  );
}
