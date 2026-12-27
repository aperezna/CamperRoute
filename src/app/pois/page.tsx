"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { AppShell } from "../../components/app-shell";
import { useI18n } from "../../i18n";

type Poi = { id: string; name: string; category: string; status: "visited" | "wishlist"; lat: number; lng: number };
type ApiResponse<T> = { data?: T; error?: { code: string; message: string } };

export default function PoisPage() {
  const { t } = useI18n();
  const [pois, setPois] = useState<Poi[]>([]);
  const [poiFilter, setPoiFilter] = useState<"all" | Poi["status"]>("all");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<Poi["status"]>("wishlist");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const response = await fetch("/api/v1/pois"); const payload = await response.json() as ApiResponse<Poi[]>; if (!response.ok) throw new Error(payload.error?.code === "UNAUTHORIZED" ? t("resource.unauthorized") : payload.error?.message ?? t("resource.error")); setPois(payload.data ?? []); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setLoading(false); }
  }, [t]);
  useEffect(() => { void load(); }, [load]);
  const filteredPois = poiFilter === "all" ? pois : pois.filter((poi) => poi.status === poiFilter);
  async function createPoi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError("");
    try { const response = await fetch("/api/v1/pois", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, category, status, lat: Number(lat), lng: Number(lng) }) }); const payload = await response.json() as ApiResponse<Poi>; if (!response.ok) throw new Error(payload.error?.message ?? t("resource.error")); if (payload.data) setPois((current) => [...current, payload.data as Poi]); setName(""); setCategory(""); setLat(""); setLng(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t("resource.error")); }
    finally { setCreating(false); }
  }
  return <AppShell><header className="page-header"><div><p className="eyebrow">{t("pois.eyebrow")}</p><h1>{t("pois.title")}</h1><p className="page-subtitle">{t("pois.subtitle")}</p></div></header><section className="resource-toolbar"><button className={`filter-chip ${poiFilter === "all" ? "active" : ""}`} type="button" onClick={() => setPoiFilter("all")}>{t("pois.all")}</button><button className={`filter-chip ${poiFilter === "visited" ? "active" : ""}`} type="button" onClick={() => setPoiFilter("visited")}>{t("pois.visited")}</button><button className={`filter-chip ${poiFilter === "wishlist" ? "active" : ""}`} type="button" onClick={() => setPoiFilter("wishlist")}>{t("pois.wishlist")}</button></section>{error ? <div className="form-error resource-notice" role="alert">{error}<button className="text-link" type="button" onClick={() => void load()}>{t("resource.retry")}</button></div> : null}<section className="resource-layout"><div className="resource-list">{loading ? <p className="loading-state">{t("resource.loading")}</p> : filteredPois.length ? filteredPois.map((poi) => <article className="resource-card" key={poi.id}><span className="panel-icon">P</span><div><h2>{poi.name}</h2><p>{poi.category} · {poi.status === "visited" ? t("resource.visited") : t("resource.wishlist")} · {poi.lat}, {poi.lng}</p></div></article>) : <div className="empty-panel resource-empty"><span className="panel-icon">P</span><h2>{t("pois.emptyTitle")}</h2><p>{t("pois.emptyDescription")}</p></div>}</div><form className="resource-form" onSubmit={createPoi}><p className="eyebrow">{t("resource.createPoi")}</p><label>{t("resource.poiName")}<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={160} /></label><label>{t("resource.category")}<input value={category} onChange={(event) => setCategory(event.target.value)} required maxLength={80} /></label><label>{t("resource.status")}<select value={status} onChange={(event) => setStatus(event.target.value as Poi["status"])}><option value="visited">{t("resource.visited")}</option><option value="wishlist">{t("resource.wishlist")}</option></select></label><div className="form-row"><label>{t("resource.latitude")}<input type="number" min="-90" max="90" step="any" value={lat} onChange={(event) => setLat(event.target.value)} required /></label><label>{t("resource.longitude")}<input type="number" min="-180" max="180" step="any" value={lng} onChange={(event) => setLng(event.target.value)} required /></label></div><button className="button button-primary" disabled={creating}>{creating ? t("common.working") : t("resource.save")}</button></form></section></AppShell>;
}
