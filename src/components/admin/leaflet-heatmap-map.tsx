"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import type { MapCoordinate } from "@/lib/map-types";

type HeatPoint = MapCoordinate & { weight: number };
const PILLCO_MARCA_CENTER: [number, number] = [-9.97, -76.2522];
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>';

export function LeafletHeatmapMap({ points, locatedCount, unlocatedCount }: { points: HeatPoint[]; locatedCount: number; unlocatedCount: number }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const maxWeight = Math.max(1, ...points.map((point) => point.weight));

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      if (!host.current) return;
      try {
        const L = await import("leaflet");
        if (cancelled || !host.current) return;
        leaflet.current = L;
        const instance = L.map(host.current, { center: PILLCO_MARCA_CENTER, zoom: 12, scrollWheelZoom: false });
        L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(instance);
        map.current = instance;
        layer.current = L.layerGroup().addTo(instance);
        setError("");
      } catch {
        if (!cancelled) setError("No se pudo cargar el mapa. Revisa tu conexión e inténtalo de nuevo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void initialize();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      layer.current = null;
      leaflet.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const L = leaflet.current;
    const group = layer.current;
    if (!instance || !L || !group) return;
    group.clearLayers();
    for (const point of points) {
      const intensity = Math.min(1, point.weight / maxWeight);
      const rings = [
        { radius: 520 + intensity * 160, color: "#ef4444", opacity: 0.08 + intensity * 0.08 },
        { radius: 300 + intensity * 100, color: "#f97316", opacity: 0.1 + intensity * 0.12 },
        { radius: 130 + intensity * 45, color: "#dc2626", opacity: 0.14 + intensity * 0.2 },
      ];
      for (const ring of rings) L.circle([point.lat, point.lng], {
        radius: ring.radius,
        color: ring.color,
        weight: 0,
        fillColor: ring.color,
        fillOpacity: ring.opacity,
        interactive: false,
      }).addTo(group);
    }
  }, [points, maxWeight, loading]);

  return <section className="panel"><h2 className="font-bold">Mapa de calor de reclamos</h2><p className="mt-1 text-xs text-slate-500">Concentración aproximada por lugar de los hechos. El mapa agrupa las ubicaciones en celdas de alrededor de 1 km.</p>
    <div ref={host} className="mt-4 h-[480px] w-full rounded-lg bg-slate-100" aria-label="Mapa de calor de reclamos en Pillco Marca con OpenStreetMap" />
    {loading && <p role="status" className="mt-2 text-sm text-slate-500">Cargando mapa…</p>}
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600"><span>{locatedCount} reclamos con ubicación aproximada</span><span>{unlocatedCount} sin coordenadas</span></div>
    {!locatedCount && !loading && <p className="mt-2 text-sm text-amber-800">No hay reclamos geolocalizados en el periodo. Marca un punto al registrar los siguientes reclamos.</p>}
    <p className="mt-2 text-xs text-slate-500">© <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. <a className="underline" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Informar un problema del mapa</a>.</p>
  </section>;
}
