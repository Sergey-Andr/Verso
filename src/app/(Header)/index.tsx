"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";

const SearchCity = dynamic(() => import("@/app/(components)/SearchCity"), {
  ssr: false,
});

const Settings = dynamic(
  () => import("@/app/(Header)/components/SettingsDesktop"),
  {
    ssr: false,
  },
);

const SidebarMyCities = dynamic(
  () => import("@/app/(Header)/components/SidebarMyCities"),
  { ssr: false },
);

const SidebarUaCities = dynamic(
  () => import("@/app/(Header)/components/SidebarUaCities"),
  { ssr: false },
);

/*
 * Десктопный сайдбар (бывший верхний Header).
 * position: fixed внутри #main-wrapper — у контейнера есть transform (ScreenScalar),
 * поэтому сайдбар прибит к холсту 1920×1080 и не участвует в прокрутке контента.
 */
const Header = () => {
  const { t } = useTranslation();

  return (
    <aside className="fixed top-0 left-0 z-100 flex h-[1080px] w-[18.5rem] flex-col border-r-2 border-white/10 bg-gradient-to-b from-[rgba(151,120,244,0.08)] to-[rgba(10,8,29,0.35)] px-4 pt-8 pb-6 backdrop-blur-xl">
      <Link href="/" className="relative mb-7 flex items-center gap-4 px-2">
        <Image
          src="/logo.png"
          alt=""
          aria-hidden="true"
          width={48}
          height={48}
          sizes="48px"
          priority
          className="shadow-violet rounded-full"
        />
        <p className="relative z-10 text-3xl text-white">Verso</p>
        <div className="bg-conic-gradient absolute top-0 left-1/4 -z-1 h-12 w-28 rounded-3xl blur-2xl" />
      </Link>

      <div className="relative z-50 mb-6 h-11 w-full shrink-0">
        <SearchCity className="w-full" />
      </div>

      <div className="relative z-10 -mx-2 flex-1 space-y-6 overflow-y-auto px-2 [scrollbar-color:rgba(179,151,253,.3)_transparent] [scrollbar-width:thin]">
        <SidebarMyCities />
        <div className="h-0.5 w-full bg-gradient-to-r from-white/0 via-white/20 to-white/0" />
        <SidebarUaCities />
      </div>

      <div className="mt-4 flex shrink-0 items-center gap-3 border-t border-white/10 pt-4">
        <div className="h-11 w-14 shrink-0">
          <Settings />
        </div>
        <span className="text-sm text-white/70">{t("sidebar.settings")}</span>
      </div>
    </aside>
  );
};

export default Header;
