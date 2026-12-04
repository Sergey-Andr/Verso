"use client";
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import { HandleSettingsBtn } from "@/app/(pages)/Home/types/handlers";
import BodyPortal from "@/app/(components)/BodyPortal";
import { DEFAULT_LANG_STORE_NAME, toLanguage } from "@/constants/i18n";
import { useSubscription } from "@/providers/WebSocketProvider";
import { getStoredData, setCookie, setStoredData } from "@/utils/store";
import { TIMESTAMP } from "@/app/(pages)/Home/constants/shared";
import { subscription } from "@/services/subscription";
import { policyPath, swapLanguageInPath } from "@/middleware/localePath";
import Link from "next/link";
import { PREV_PATH } from "@/constants";
import { usePathname, useRouter } from "next/navigation";
import { usePWAInstall } from "@/providers/PWAInstallProvider";
import cx from "clsx";
import dayjs from "@/utils/dayjs";
import WeatherNotifications, {
  BellIcon,
} from "@/app/(components)/WeatherNotifications/WeatherNotifications";

const setRow =
  "flex items-center gap-3.5 p-[15px_4px] border-b border-[rgba(179,151,253,.1)]";
const ic =
  "w-[38px] h-[38px] rounded-xl flex items-center justify-center bg-[rgba(151,120,244,.12)] border border-[rgba(179,151,253,.18)] text-soft-purple";
const n = "text-sm font-bold";
const d = "text-xs text-white/40 mt-0.5";
const right = "ml-auto flex items-center gap-2";
const seg =
  "flex bg-[rgba(10,8,29,.55)] border border-[rgba(179,151,253,.2)] p-1 gap-0.5 rounded-lg [&_button]:text-white/60 [&_button]:cursor-pointer [&_button]:p-[6px_13px] [&_button]:rounded-lg [&_button]:[transition: var(--tr)] [&_button]:text-xs";
const on =
  "bg-[linear-gradient(180deg,rgba(151,120,244,.34),rgba(108,84,178,.2))] !text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,.12)]";
const linkChip =
  "text-xs font-bold text-soft-purple flex items-center gap-2 hover:underline cursor-pointer py-2";

const SettingsDesktop = () => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<{
    lang: string | null;
    time: string | null;
  }>({ lang: null, time: null });
  const pathnane = usePathname();
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const blurRef = useRef<HTMLDivElement>(null);
  const { t, i18n } = useTranslation();

  const [isIOSClicked, setIsIOSClicked] = useState(false);
  const { canInstall, install, isInstalled, isIOS } = usePWAInstall();

  useSubscription(DEFAULT_LANG_STORE_NAME, (s) => {
    setSelected((prev) => ({ ...prev, lang: s }));
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      document.body.style.setProperty("overflow", "hidden");
      dialog.show();
      blurRef.current?.style.setProperty("display", "block", "important");

      dialog.offsetHeight;
      blurRef.current?.offsetHeight;
      blurRef.current?.style.setProperty("opacity", "1", "important");

      dialog.style.setProperty("opacity", "1", "important");
      dialog.style.setProperty("scale", "1", "important");
      dialog.style.setProperty("translate", "-50% -50%", "important");
    } else if (!open && dialog.open) {
      document.body.style.setProperty("overflow", "auto");
      blurRef.current?.style.setProperty("opacity", "0", "important");

      dialog.style.setProperty("opacity", "0", "important");
      dialog.style.setProperty("scale", "0.98", "important");
      dialog.style.setProperty(
        "translate",
        "-50% calc(-50% + 24px)",
        "important",
      );

      const timer = setTimeout(() => {
        blurRef.current?.style.setProperty("display", "none", "important");
        dialog.close();
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [open]);

  useLayoutEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!open) return;

      const dlg = dialogRef.current;
      if (
        dlg &&
        !dlg.contains(e.target as Node) &&
        !wrapperRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (open && e.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleSettingsBtn: HandleSettingsBtn = (state: boolean) => {
    setOpen(state);
  };

  const commit = async ({ option, type }: any) => {
    if (type === TIMESTAMP)
      setSelected((prev) => ({ ...prev, time: option.value }));
    else setSelected((prev) => ({ ...prev, lang: option.value }));

    setStoredData(type, option.value);
    await subscription({ key: type, value: option.value });

    if (type === DEFAULT_LANG_STORE_NAME) {
      await i18n.changeLanguage(option.value);
      setCookie(type, option.value);
      router.push(swapLanguageInPath(pathnane, toLanguage(option.value)));
    }
  };

  const { language, timestamp } = useMemo(() => {
    return {
      language: [
        { label: "Українська", value: "uk" },
        { label: "Русский", value: "ru" },
        { label: "English", value: "en" },
      ],
      timestamp: [
        { label: dayjs().format("HH:mm"), value: "24" },
        { label: dayjs().locale("en").format("hh:mm A"), value: "12" },
      ],
    };
  }, [i18n.language]);

  useEffect(() => {
    const storedLang = getStoredData(DEFAULT_LANG_STORE_NAME);
    const storedTime = getStoredData(TIMESTAMP);
    const knownLang = language.some((o) => o.value === storedLang);
    const knownTime = timestamp.some((o) => o.value === storedTime);

    const activeLang =
      language.find((o) => o.value === i18n.language) ??
      language.find((o) => i18n.language?.startsWith(o.value)) ??
      language[0];

    setSelected({
      lang: knownLang ? storedLang : activeLang.value,
      time: knownTime ? storedTime : timestamp[0].value,
    });
  }, [i18n.language, language, timestamp]);

  return (
    <div ref={wrapperRef} className="w-full">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="group flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl border border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.4)] px-3 duration-200 hover:border-[rgba(179,151,253,.4)] hover:shadow-[0_0_16px_rgba(139,92,246,.2)]"
      >
        <Image
          className="relative z-10 shrink-0"
          src="/shared/settings.svg"
          alt=""
          aria-hidden
          width={18}
          height={18}
        />
        <span className="text-sm font-semibold text-white/70 duration-200 group-hover:text-white">
          {t("header.settings.label_settings")}
        </span>
      </button>
      <BodyPortal>
        <div
          ref={blurRef}
          className="fixed inset-0 hidden bg-black/15 opacity-0 backdrop-blur-xs [transition:var(--tr)]"
        />
        <dialog
          ref={dialogRef}
          className="fixed inset-1/2 h-fit w-[min(520px,94vw)] [translate:-50%_calc(-50%_+_24px)] [scale:0.98] rounded-3xl border border-[rgba(179,151,253,.3)] bg-[linear-gradient(180deg,#1b1548f0,#110d2df8)] p-6 text-white opacity-0 [transition:opacity_var(--tr),scale_var(--tr),translate_var(--tr)]"
          onClose={() => setOpen(false)}
          data-state={open ? "open" : "closed"}
          aria-hidden={!open}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-6 flex items-center justify-between font-bold">
            {t("header.settings.label_settings")}
            <button
              className="ml-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)] [transition:var(--tr)] hover:border-[rgba(179,151,253,.44)] hover:shadow-[0_0_16px_rgba(139,92,246,.22)] [&_svg]:text-white/60 hover:[&_svg]:text-white"
              onClick={() => {
                handleSettingsBtn(false);
              }}
              aria-label={t("header.settings.aria_close")}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <ul>
            <li className={setRow}>
              <div className={ic}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
                  <path d="M2 12h20" />
                </svg>
              </div>
              <div>
                <div className={n}>{t("header.settings.language")}</div>
                <div className={d}>{t("header.settings.language_sub")}</div>
              </div>
              <div className={right}>
                <div className={seg} data-seg>
                  {language.map((lang) => (
                    <button
                      key={lang.value}
                      onClick={() =>
                        commit({
                          option: lang,
                          type: DEFAULT_LANG_STORE_NAME,
                        })
                      }
                      className={selected?.lang === lang.value ? on : ""}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </li>
            <div className={setRow}>
              <div className={ic}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <div>
                <div className={n}>{t("header.settings.time")}</div>
                <div className={d}>{t("header.settings.time_sub")}</div>
              </div>
              <div className={right}>
                <div className={seg} data-seg>
                  {timestamp.map((ts) => (
                    <button
                      key={ts.value}
                      onClick={() =>
                        commit({ option: ts, type: TIMESTAMP, i18n })
                      }
                      className={selected?.time === ts.value ? on : ""}
                    >
                      {ts.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className={cx(setRow, "flex-wrap")}>
              <div className={ic}>
                <BellIcon />
              </div>
              <div>
                <div className={n}>{t("notifications.title")}</div>
                <div className={d}>{t("notifications.sub")}</div>
              </div>
              <WeatherNotifications variant="desktop" />
            </div>
            <div className={setRow}>
              <div className={ic}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <ellipse cx="12" cy="5" rx="9" ry="3" />
                  <path d="M3 5v14a9 3 0 0 0 18 0V5" />
                  <path d="M3 12a9 3 0 0 0 18 0" />
                </svg>
              </div>
              <div>
                <div className={n}>{t("header.settings.data_source")}</div>
                <div className={d}>{t("header.settings.data_source_sub")}</div>
              </div>
              <div className={right}>
                <Link
                  onClick={() => handleSettingsBtn(false)}
                  href="https://open-meteo.com/"
                  target="_blank"
                  className={linkChip}
                >
                  Open-Meteo
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 17 17 7M8 7h9v9" />
                  </svg>
                </Link>
              </div>
            </div>
            <div className={setRow}>
              <div className={ic}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M12 15V3" />
                </svg>
              </div>
              <div>
                <div className={n}>{t("header.settings.download_app")}</div>
                <div className={d}>Windows · iOS · Linux</div>
              </div>
              <div className={right}>
                <button
                  onClick={() => {
                    isIOS ? setIsIOSClicked(true) : install();
                  }}
                  className={cx(
                    linkChip,
                    (isInstalled || !canInstall) &&
                      "!cursor-default opacity-60",
                  )}
                >
                  {t("header.settings.download_app_btn")}
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
              {isIOS && isIOSClicked && (
                <dialog
                  open
                  className="fixed top-1/2 left-1/2 z-50 m-0 h-fit w-fit -translate-x-1/2 -translate-y-1/2 bg-transparent p-0"
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    className="flex h-fit w-fit items-center justify-center"
                    onClick={(e) => {
                      if (e.target === e.currentTarget) setIsIOSClicked(false);
                    }}
                  >
                    <div className="w-[20rem] rounded-xl bg-black/40 p-4 text-white backdrop-blur-md">
                      <h3 className="mb-2 text-lg">
                        {t("header.settings.ios_download.label")}
                      </h3>
                      <ol className="list-decimal space-y-1 pl-5 text-sm">
                        <li>{t("header.settings.ios_download.l1")}</li>
                        <li>{t("header.settings.ios_download.l2")}</li>
                        <li>{t("header.settings.ios_download.l3")}</li>
                      </ol>
                      <button
                        className="mt-4"
                        onClick={() => setIsIOSClicked(false)}
                      >
                        {t("header.settings.ios_download.apply")}
                      </button>
                    </div>
                  </div>
                </dialog>
              )}
            </div>
            <div className={setRow}>
              <div className={ic}>
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                </svg>
              </div>
              <div>
                <div className={n}>{t("header.settings.privacy_policy")}</div>
                <div className={d}>
                  {t("header.settings.privacy_policy_sub")}
                </div>
              </div>
              <div className={right}>
                <Link
                  onClick={() => {
                    setCookie(PREV_PATH, pathnane);
                    handleSettingsBtn(false);
                  }}
                  href={policyPath(toLanguage(i18n.language))}
                  className={linkChip}
                >
                  {t("header.settings.privacy_policy_btn")}
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </Link>
              </div>
            </div>
            <div className="pt-4 text-center text-xs text-white/20">
              Verso · {t("version")} 2.0.0
            </div>
          </ul>
        </dialog>
      </BodyPortal>
    </div>
  );
};

export default SettingsDesktop;
