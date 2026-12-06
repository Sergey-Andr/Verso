import type { Metadata } from "next";
import { Language } from "@/constants/i18n";
import {
  InviteLink,
  invitePath,
  invitePreviewPath,
} from "@/app/(components)/Invite/inviteLink";
import { COMPARE_FRAME } from "@/app/(components)/Compare/frame";

type Translate = (key: string, vars?: Record<string, string>) => string;

const FALLBACK_IMAGE = {
  url: "/web-app-manifest-512x512.png",
  width: 512,
  height: 512,
};

export const inviteMetadata = (
  invite: InviteLink,
  lang: Language,
  t: Translate,
): Metadata => {
  const title = invite.other
    ? t("invite.meta_title", {
        from: invite.sender.cityLabel,
        to: invite.other.cityLabel,
      })
    : t("invite.meta_title_single", { from: invite.sender.cityLabel });
  const description = t("invite.meta_description");
  const preview = invitePreviewPath(invite, lang);
  const image = preview
    ? {
        url: preview,
        width: COMPARE_FRAME.width,
        height: COMPARE_FRAME.height,
        alt: t("compare.aria_scene"),
        type: "image/png",
      }
    : { ...FALLBACK_IMAGE, alt: "Verso" };

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: invitePath(invite, lang),
      siteName: "Verso",
      type: "website",
      locale: lang,
      images: [image],
    },
    twitter: {
      card: preview ? "summary_large_image" : "summary",
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
};
