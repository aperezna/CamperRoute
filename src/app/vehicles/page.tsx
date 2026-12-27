"use client";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { useI18n } from "../../i18n";

type Vehicle = { id: string; name: string };

type ApiResponse<T> = { data?: T; error?: { code: string; message: string } };

export default function VehiclesPage() {
  const { t } = useI18n();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const loadVehicles = useCallback(async () => {
    setLoading(true); setError("");
    try { const response = await fetch("/api/v1/vehicles"); const payload = await response.json() as ApiResponse<Vehicle[]>; if (!response.ok) throw new Error(payload.error?.code === "UNAUTHORIZED" ? t("resource.unauthorized") : payload.error?.message ?? t("resource.error")); setVehicles(payload.data ?? []); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setLoading(false); }
  }, [t]);
  useEffect(() => { void loadVehicles(); }, [loadVehicles]);
  async function createVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try { const response = await fetch("/api/v1/vehicles", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) }); const payload = await response.json() as ApiResponse<Vehicle>; if (!response.ok) throw new Error(payload.error?.message ?? t("resource.error")); if (payload.data) setVehicles((current) => [...current, payload.data as Vehicle]); setName(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setCreating(false); }
  }
  return <AppShell><header className="page-header"><div><p className="eyebrow">{t("vehicles.eyebrow")}</p><h1>{t("vehicles.title")}</h1><p className="page-subtitle">{t("vehicles.subtitle")}</p></div></header>{error ? <div className="form-error resource-notice" role="alert">{error}<button className="text-link" type="button" onClick={() => void loadVehicles()}>{t("resource.retry")}</button></div> : null}<section className="resource-layout"><div className="resource-list">{loading ? <p className="loading-state">{t("resource.loading")}</p> : vehicles.length ? vehicles.map((vehicle) => <article className="resource-card" key={vehicle.id}><span className="panel-icon">V</span><div><h2>{vehicle.name}</h2><p>{t("vehicles.subtitle")}</p></div></article>) : <div className="empty-panel resource-empty"><span className="panel-icon">V</span><h2>{t("vehicles.emptyTitle")}</h2><p>{t("vehicles.emptyDescription")}</p><Link className="button button-quiet" href="/onboarding">{t("vehicles.setup")}</Link></div>}</div><form className="resource-form" onSubmit={createVehicle}><p className="eyebrow">{t("resource.createVehicle")}</p><label>{t("resource.vehicleName")}<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} /></label><button className="button button-primary" disabled={creating}>{creating ? t("common.working") : t("resource.save")}</button></form></section></AppShell>;
}
