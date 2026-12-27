"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { useI18n } from "../../i18n";

type Vehicle = { id: string; name: string };
type Route = { id: string; name: string; vehicleId: string };
type ApiResponse<T> = { data?: T; error?: { code: string; message: string } };

export default function RoutesPage() {
  const { t } = useI18n();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const [routesResponse, vehiclesResponse] = await Promise.all([fetch("/api/v1/routes"), fetch("/api/v1/vehicles")]); const routesPayload = await routesResponse.json() as ApiResponse<Route[]>; const vehiclesPayload = await vehiclesResponse.json() as ApiResponse<Vehicle[]>; if (!routesResponse.ok || !vehiclesResponse.ok) throw new Error((routesPayload.error?.code === "UNAUTHORIZED" || vehiclesPayload.error?.code === "UNAUTHORIZED") ? t("resource.unauthorized") : t("resource.error")); const nextVehicles = vehiclesPayload.data ?? []; setRoutes(routesPayload.data ?? []); setVehicles(nextVehicles); setVehicleId((current) => current || nextVehicles[0]?.id || ""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setLoading(false); }
  }, [t]);
  useEffect(() => { void load(); }, [load]);
  async function createRoute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try { const response = await fetch("/api/v1/routes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, vehicleId }) }); const payload = await response.json() as ApiResponse<Route>; if (!response.ok) throw new Error(payload.error?.message ?? t("resource.error")); if (payload.data) setRoutes((current) => [...current, payload.data as Route]); setName(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setCreating(false); }
  }
  const vehicleName = (id: string) => vehicles.find((vehicle) => vehicle.id === id)?.name ?? id;
  const filteredRoutes = routes.filter((route) => route.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  return <AppShell><header className="page-header"><div><p className="eyebrow">{t("routes.eyebrow")}</p><h1>{t("routes.title")}</h1><p className="page-subtitle">{t("routes.subtitle")}</p></div></header><section className="resource-toolbar"><input aria-label={t("routes.search")} placeholder={t("routes.search")} value={search} onChange={(event) => setSearch(event.target.value)} /><span className="filter-chip active">{t("routes.status")}</span></section>{error ? <div className="form-error resource-notice" role="alert">{error}<button className="text-link" type="button" onClick={() => void load()}>{t("resource.retry")}</button></div> : null}<section className="resource-layout"><div className="resource-list">{loading ? <p className="loading-state">{t("resource.loading")}</p> : filteredRoutes.length ? filteredRoutes.map((route) => <article className="resource-card" key={route.id}><span className="panel-icon">R</span><div><h2>{route.name}</h2><p>{t("resource.vehicle")}: {vehicleName(route.vehicleId)}</p></div></article>) : <div className="empty-panel resource-empty"><span className="panel-icon">R</span><h2>{t("routes.emptyTitle")}</h2><p>{t("routes.emptyDescription")}</p></div>}</div><form className="resource-form" onSubmit={createRoute}><p className="eyebrow">{t("resource.createRoute")}</p><label>{t("resource.routeName")}<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={160} /></label><label>{t("resource.vehicle")}<select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} required disabled={!vehicles.length}><option value="" disabled>{t("resource.noVehicles")}</option>{vehicles.map((vehicle) => <option value={vehicle.id} key={vehicle.id}>{vehicle.name}</option>)}</select></label><button className="button button-primary" disabled={creating || !vehicles.length}>{creating ? t("common.working") : t("resource.save")}</button></form></section></AppShell>;
}
