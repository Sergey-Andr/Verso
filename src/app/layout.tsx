import Image from "next/image";
import React, { ReactNode } from "react";
import "./globals.css";
import { cookies, headers } from "next/headers";
import { useTranslation } from "@/../i18n.server";
import { DEFAULT_LANG_STORE_NAME } from "@/constants/i18n";
import { Metadata, Viewport } from "next";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";
import Provider from "@/provider";
import DesktopSky from "@/app/(components)/DesktopSky";
import { ResourcesOptions } from "@/types/i18n";
import cx from "clsx";
import Script from "next/script";
import { Inter } from "next/font/google";
import { BLURED_NIGHT_SKY_MOBILE, USER_AGENT } from "@/constants";
import Header from "@/app/(Header)";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  preload: true,
  variable: "--font-inter",
  fallback: ["system-ui", "Arial"],
});

export const generateViewport = (): Viewport => {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
  };
};

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await useTranslation();
  return {
    title: "Verso",
    description: t("root.description"),
    icons: {
      icon: [{ url: "/logo.png" }],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
    manifest: "/manifest.webmanifest",
    verification: { google: "xabuFThnzUvomzslN4oDvdyvBKzWhRyUs0_GyVzKK1g" },
  };
}

const resources: ResourcesOptions = {
  uk: {
    translation: uk,
  },
  ru: {
    translation: ru,
  },
  en: {
    translation: en,
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const lng = (await cookies()).get(DEFAULT_LANG_STORE_NAME)?.value || "uk";
  await useTranslation();
  const deviceType = (await cookies()).get(USER_AGENT)?.value;

  return (
    <html
      lang={lng}
      dir="ltr"
      className={cx(
        "main-content h-full w-full [scrollbar-color:rgba(179,151,253,.3)_rgba(12,9,32,.9)] [scrollbar-width:thin]",
        inter.variable,
      )}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 24px)" }}
    >
      <head>
        <link
          rel="preconnect"
          href="https://api.open-meteo.com"
          crossOrigin=""
        />
        <link
          rel="preconnect"
          href="https://air-quality-api.open-meteo.com"
          crossOrigin=""
        />
        <link
          rel="preload"
          as="image"
          imageSrcSet="/shared/house.webp"
          imageSizes="(min-width:1280px) 450px, 90vw"
        />
        <link
          rel="preload"
          as="image"
          imageSrcSet="/shared/house.mobile.webp"
          imageSizes="(min-width:1280px) 360px, 360px"
        />
      </head>
      {deviceType === "desktop" ? (
        <>
          <body>
            <div
              id="main-wrapper"
              className={cx(
                `relative isolate flex h-fit min-h-dvh w-full flex-col items-center px-4 py-6 font-[inter] antialiased [scrollbar-color:rgba(179,151,253,.3)_transparent] [scrollbar-width:thin] sm:px-6 lg:py-8 lg:pr-8 lg:pl-[19.5rem] 2xl:py-10 2xl:pr-10 2xl:pl-[21.25rem]`,
              )}
            >
              <DesktopSky />
              <Provider
                locale={lng}
                resources={resources}
                deviceType={deviceType}
              >
                <Header />
                {children}
              </Provider>
            </div>
            <Script id="force-manifest" strategy="beforeInteractive">
              {`
              (function(){
                var h = document.head, b = document.body;
                var inHead = h.querySelector('link[rel="manifest"]');
                var inBody = b.querySelector('link[rel="manifest"]');
                if (!inHead && inBody) h.appendChild(inBody);
                if (!inHead && !inBody) {
                  var l = document.createElement('link');
                  l.rel = 'manifest';
                  l.href = '/manifest.webmanifest';
                  h.appendChild(l);
                }
                b.querySelectorAll('link[rel="manifest"]').forEach(function(n){
                  if (n.parentElement === b) n.remove();
                });
              })();
            `}
            </Script>
          </body>
        </>
      ) : (
        <body className="h-full w-full">
          <Image
            className="absolute top-0 left-0 -z-3 h-full w-full object-cover"
            src="/background/bg-night-sky.mobile.webp"
            alt=""
            fill
            priority
            placeholder="blur"
            blurDataURL={BLURED_NIGHT_SKY_MOBILE}
          />
          <Provider locale={lng} resources={resources} deviceType={deviceType}>
            {children}
          </Provider>
          <Script id="force-manifest" strategy="beforeInteractive">
            {`
            (function(){
              var h = document.head, b = document.body;
              var inHead = h.querySelector('link[rel="manifest"]');
              var inBody = b.querySelector('link[rel="manifest"]');
              if (!inHead && inBody) h.appendChild(inBody);
              if (!inHead && !inBody) {
                var l = document.createElement('link');
                l.rel = 'manifest';
                l.href = '/manifest.webmanifest';
                h.appendChild(l);
              }
              b.querySelectorAll('link[rel="manifest"]').forEach(function(n){
                if (n.parentElement === b) n.remove();
              });
            })();
          `}
          </Script>
        </body>
      )}
    </html>
  );
}
