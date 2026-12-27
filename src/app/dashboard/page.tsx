"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { useI18n } from "../../i18n";

type Vehicle = { id: string; name: string };
type Route = { id: string; vehicleId: string; name: string };
type Poi = { id: string; name: string };
type ApiResponse<T> = { data?: T; error?: { code: string; message: string } };

export default function DashboardPage() {
  const { t } = useI18n();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [pois, setPois] = useState<Poi[]>([]);
  const [vehicleId, setVehicleId] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try {
        const responses = await Promise.all([fetch("/api/v1/vehicles"), fetch("/api/v1/routes"), fetch("/api/v1/pois")]);
        const payloads = await Promise.all(responses.map((response) => response.json() as Promise<ApiResponse<unknown>>));
        if (responses.some((response) => !response.ok)) throw new Error(payloads.find((payload) => payload.error?.code === "UNAUTHORIZED") ? t("resource.unauthorized") : t("dashboard.resourceError"));
        if (active) { setVehicles((payloads[0].data as Vehicle[] | undefined) ?? []); setRoutes((payloads[1].data as Route[] | undefined) ?? []); setPois((payloads[2].data as Poi[] | undefined) ?? []); }
      } catch (reason) { if (active) setError(reason instanceof Error ? reason.message : t("dashboard.resourceError")); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [t]);
  const visibleRoutes = useMemo(() => vehicleId === "all" ? routes : routes.filter((route) => route.vehicleId === vehicleId), [routes, vehicleId]);
  const kpis = [[t("dashboard.trips"), String(visibleRoutes.length), visibleRoutes.length ? t("dashboard.start") : t("dashboard.noRoutes")], [t("dashboard.places"), String(pois.length), pois.length ? t("pois.visited") : t("dashboard.noRoutes")], [t("dashboard.health"), "—", t("dashboard.ready")]];
  return <AppShell><header className="page-header dashboard-header"><div><p className="eyebrow">{t("dashboard.date")}</p><h1>{t("dashboard.greeting")}</h1><p className="page-subtitle">{t("dashboard.subtitle")}</p></div><div className="header-actions"><label className="dashboard-filter">{t("dashboard.selectVehicle")}<select aria-label={t("dashboard.selectVehicle")} value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} disabled={loading}><option value="all">{t("dashboard.allVehicles")}</option>{vehicles.map((vehicle) => <option value={vehicle.id} key={vehicle.id}>{vehicle.name}</option>)}</select></label><Link className="button button-primary" href="/routes">{t("dashboard.plan")}</Link></div></header>{error ? <p className="form-error resource-notice" role="alert">{error}</p> : null}<section className="kpi-grid" aria-label={t("dashboard.kpis")}>{kpis.map(([label, value, note]) => <article className="kpi-card" key={label}><p className="eyebrow">{label}</p><strong className="kpi-value">{loading ? "…" : value}</strong><p className="kpi-note">{note}</p></article>)}</section><section className="dashboard-grid"><article className="map-card"><div className="card-heading"><div><p className="eyebrow">{t("dashboard.map")}</p><h2>{t("dashboard.story")}</h2></div><span className="status-pill status-ok">{t("dashboard.live")}</span></div><div className="map-placeholder"><div className="map-grid" /><p>{t("dashboard.add")}</p></div></article><aside className="alerts-card"><div className="card-heading"><div><p className="eyebrow">{t("dashboard.maintenance")}</p><h2>{t("dashboard.topAlerts")}</h2></div></div><div className="empty-state"><span className="panel-icon">—</span><p>{t("dashboard.noMaintenance")}</p><span>{t("dashboard.watch")}</span></div></aside></section></AppShell>;
}
