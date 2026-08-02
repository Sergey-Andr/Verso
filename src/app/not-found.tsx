import React from "react";
import Link from "next/link";
import { useTranslation } from "@/../i18n.server";

export default async function NotFound() {
  const { t } = await useTranslation();

  return (
    <main className="flex min-h-[60dvh] w-full flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold text-white">
        {t("errors.not_found_title")}
      </h1>
      <p className="max-w-md text-base text-white/70">
        {t("errors.not_found_text")}
      </p>
      <Link href="/" className="text-soft-purple text-base font-bold underline">
        {t("errors.not_found_action")}
      </Link>
    </main>
  );
}
