"use client";

import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("page error boundary:", error);
  }, [error]);

  return (
    <main className="flex min-h-[60dvh] w-full flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold text-white">
        {t("errors.generic_title")}
      </h1>
      <p className="max-w-md text-base text-white/70">
        {t("errors.generic_text")}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-2 rounded-full bg-white/15 px-6 py-2 text-white transition-colors hover:bg-white/25"
      >
        {t("errors.retry")}
      </button>
    </main>
  );
}
