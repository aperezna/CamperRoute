"use client";
import Link from "next/link";
import { AuthForm } from "../../features/auth/components/auth-form";
import { LanguageSwitcher, useI18n } from "../../i18n";

export default function RegisterPage() {
  const { t } = useI18n();
  return <main className="auth-page"><section className="auth-art"><p className="eyebrow">CamperRoute</p><h1>{t("auth.start")}</h1><p>{t("auth.description")}</p><div className="route-line" /></section><section className="auth-card"><div className="auth-card-top"><Link className="brand auth-brand" href="/login"><span className="brand-mark">CR</span><span>CamperRoute</span></Link><LanguageSwitcher /></div><div><p className="eyebrow">{t("auth.createTitle")}</p><h2>{t("auth.start")}</h2></div><AuthForm mode="sign-up" /><p className="auth-alternate">{t("auth.existing")} <Link href="/login">{t("auth.signIn")}</Link></p></section></main>;
}
