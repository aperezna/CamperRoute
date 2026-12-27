"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "../../../i18n";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSubmitting(true);
    const path = mode === "sign-in" ? "sign-in/email" : "sign-up/email";
    const body = mode === "sign-in" ? { email, password } : { name, email, password };
    try { const response = await fetch(`/api/auth/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!response.ok) { const payload = await response.json().catch(() => null) as { message?: string } | null; throw new Error(payload?.message ?? t("auth.error")); } router.push(mode === "sign-up" ? "/onboarding" : "/dashboard"); router.refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("auth.error")); }
    finally { setSubmitting(false); }
  }
  return <form className="form-stack" onSubmit={submit}>{mode === "sign-up" ? <label>{t("auth.name")}<input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" /></label> : null}<label>{t("auth.email")}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label><label>{t("auth.password")}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} /></label>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="button button-primary" disabled={submitting}>{submitting ? t("common.working") : mode === "sign-in" ? t("auth.signIn") : t("auth.account")}</button></form>;
}
