"use client";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import cx from "clsx";
import { browserTargets, clearVisitorData } from "@/app/policy/clearVisitorData";

const DELETED_HASH = "#data-deleted";

type Stage = "idle" | "confirm" | "working" | "done" | "partial";

export default function DeleteMyData() {
  const { t } = useTranslation();
  const [stage, setStage] = useState<Stage>("idle");

  useEffect(() => {
    if (window.location.hash !== DELETED_HASH) return;
    setStage("done");
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  }, []);

  const remove = async () => {
    setStage("working");
    const report = await clearVisitorData(browserTargets());
    if (report.failed.length) {
      setStage("partial");
      return;
    }
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search + DELETED_HASH,
    );
    window.location.reload();
  };

  const button =
    "rounded-lg px-4 py-2 font-semibold transition-colors disabled:opacity-50";

  return (
    <div className="mt-4 rounded-xl border border-white/20 p-4">
      {stage === "idle" || stage === "done" || stage === "partial" ? (
        <button
          type="button"
          className={cx(button, "bg-white/15 hover:bg-white/25")}
          onClick={() => setStage("confirm")}
        >
          {t("privacy.deletion.button")}
        </button>
      ) : (
        <div className="space-y-3">
          <p>{t("privacy.deletion.confirm")}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={cx(button, "bg-red-500/70 hover:bg-red-500/90")}
              onClick={remove}
              disabled={stage === "working"}
            >
              {t("privacy.deletion.confirm_yes")}
            </button>
            <button
              type="button"
              className={cx(button, "bg-white/15 hover:bg-white/25")}
              onClick={() => setStage("idle")}
              disabled={stage === "working"}
            >
              {t("privacy.deletion.confirm_no")}
            </button>
          </div>
        </div>
      )}
      <p role="status" className="mt-3 text-white/80 empty:hidden">
        {stage === "done"
          ? t("privacy.deletion.done")
          : stage === "partial"
            ? t("privacy.deletion.partial")
            : ""}
      </p>
    </div>
  );
}
