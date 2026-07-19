import React from "react";
import I18nProvider from "@/providers/I18nextProvider";
import { ResourcesOptions } from "@/types/i18n";
import { PWAInstallProvider } from "@/providers/PWAInstallProvider";
import { DisplayFxProvider } from "@/providers/DisplayFxProvider";

type ProviderProps = {
  children: React.ReactNode;
  locale: string;
  resources: ResourcesOptions;
  deviceType: string;
};

const Provider = ({
  children,
  locale,
  resources,
  deviceType,
}: ProviderProps) => {
  let pageContent = children;

  return (
    <I18nProvider locale={locale} resources={resources}>
      <DisplayFxProvider>
        <PWAInstallProvider>{pageContent}</PWAInstallProvider>
      </DisplayFxProvider>
    </I18nProvider>
  );
};

export default Provider;
