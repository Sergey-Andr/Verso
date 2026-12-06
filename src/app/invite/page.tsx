import React from "react";
import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FIRST_CITY, LATEST_CITY, USER_AGENT } from "@/constants";
import { toLanguage } from "@/constants/i18n";
import { useTranslation } from "@/../i18n.server";
import { parseInvite } from "@/app/(components)/Invite/inviteLink";
import { inviteMetadata } from "@/app/(components)/Invite/inviteMetadata";
import { resolveInvite } from "@/app/(components)/Invite/resolveInvite";
import { readOwnPlace } from "@/app/(components)/Invite/ownPlace";
import InviteScreen from "@/app/invite/InviteScreen";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const invite = parseInvite(await searchParams);
  const { t, i18n } = await useTranslation();
  if (!invite) return { robots: { index: false, follow: false } };
  return inviteMetadata(invite, toLanguage(i18n.language), (key, vars) =>
    t(key, vars),
  );
}

export default async function InvitePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const link = parseInvite(await searchParams);
  const { i18n } = await useTranslation();
  const lang = toLanguage(i18n.language);
  const invite = link ? await resolveInvite(link, lang) : null;
  if (!invite) redirect(`/${lang}`);

  const store = await cookies();
  const own = readOwnPlace(
    store.get(LATEST_CITY)?.value,
    store.get(FIRST_CITY)?.value,
  );
  const variant =
    store.get(USER_AGENT)?.value === "mobile" ? "mobile" : "desktop";

  return <InviteScreen invite={invite} own={own} variant={variant} />;
}
