"use client";
import Link from "next/link";
import { AuthForm } from "../../features/auth/components/auth-form";
import { LanguageSwitcher, useI18n } from "../../i18n";

export default function LoginPage() {
  const { t } = useI18n();
  return <AuthPage title={t("auth.welcome")} subtitle={t("auth.continue")} alternate={t("auth.new")} linkLabel={t("auth.create")} linkHref="/register"><AuthForm mode="sign-in" /></AuthPage>;
}

function AuthPage({ title, subtitle, alternate, linkLabel, linkHref, children }: { title: string; subtitle: string; alternate: string; linkLabel: string; linkHref: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return <main className="auth-page"><section className="auth-art"><p className="eyebrow">CamperRoute</p><h1>{t("auth.tagline")}</h1><p>{t("auth.description")}</p><div className="route-line" /></section><section className="auth-card"><div className="auth-card-top"><Link className="brand auth-brand" href="/login"><span className="brand-mark">CR</span><span>CamperRoute</span></Link><LanguageSwitcher /></div><div><p className="eyebrow">{title}</p><h2>{subtitle}</h2></div>{children}<p className="auth-alternate">{alternate} <Link href={linkHref}>{linkLabel}</Link></p></section></main>;
}
