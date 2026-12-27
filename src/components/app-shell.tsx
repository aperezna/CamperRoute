"use client";

import Link from "next/link";
import { LanguageSwitcher, useI18n } from "../i18n";

const navigation = [["nav.dashboard", "/dashboard"], ["nav.routes", "/routes"], ["nav.pois", "/pois"], ["nav.vehicles", "/vehicles"]] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return <div className="app-shell"><aside className="sidebar"><Link className="brand" href="/dashboard"><span className="brand-mark">CR</span><span>CamperRoute</span></Link><p className="eyebrow sidebar-eyebrow">Nordic Overland</p><nav className="nav-list" aria-label={t("nav.primary")}>{navigation.map(([key, href]) => <Link key={href} href={href} className="nav-link"><span>{t(key)}</span>{key === "nav.dashboard" ? <span className="nav-dot" /> : null}</Link>)}</nav><div className="sidebar-footer"><Link className="secondary-link" href="/onboarding">{t("nav.vehicleSetup")}</Link><LanguageSwitcher /><span className="mono-caption">{t("common.mvp")}</span></div></aside><main className="main-content">{children}</main><nav className="bottom-nav" aria-label={t("nav.mobile")}>{navigation.slice(0, 4).map(([key, href]) => <Link key={href} href={href}>{t(key)}</Link>)}</nav></div>;
}
