"use client";
import Link from "next/link";
import { AppShell } from "../../components/app-shell";
import { useI18n } from "../../i18n";

export default function OnboardingPage() {
  const { t } = useI18n();
  return <AppShell><header className="page-header"><div><p className="eyebrow">{t("onboarding.eyebrow")}</p><h1>{t("onboarding.title")}</h1><p className="page-subtitle">{t("onboarding.subtitle")}</p></div></header><section className="empty-panel onboarding-panel"><span className="panel-icon">01</span><h2>{t("onboarding.heading")}</h2><p>{t("onboarding.description")}</p><Link className="button button-primary" href="/vehicles">{t("common.continue")}</Link></section></AppShell>;
}
