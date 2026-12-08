"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, CircleMarker as LeafletMarker } from "leaflet";
import type { MapCoordinate } from "@/lib/map-types";

const PILLCO_MARCA_CENTER: [number, number] = [-9.97, -76.2522];
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>';

export function LeafletMapPicker({ value, onChange }: { value: MapCoordinate | null; onChange: (value: MapCoordinate | null) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<LeafletMarker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  useEffect(() => { valueRef.current = value; }, [value]);

  useEffect(() => {
    let cancelled = false;
    let clickHandler: ((event: import("leaflet").LeafletMouseEvent) => void) | null = null;

    async function initialize() {
      if (!host.current) return;
      try {
        const L = await import("leaflet");
        if (cancelled || !host.current) return;
        leaflet.current = L;
        const selected = valueRef.current;
        const center: [number, number] = selected ? [selected.lat, selected.lng] : PILLCO_MARCA_CENTER;
        const instance = L.map(host.current, { center, zoom: selected ? 16 : 13, scrollWheelZoom: false });
        L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(instance);
        map.current = instance;
        if (selected) marker.current = L.circleMarker(center, { radius: 8, color: "#fff", weight: 3, fillColor: "#1d4ed8", fillOpacity: 1 }).addTo(instance);
        clickHandler = (event) => {
          const point = { lat: event.latlng.lat, lng: event.latlng.lng };
          marker.current?.remove();
          marker.current = L.circleMarker(event.latlng, { radius: 8, color: "#fff", weight: 3, fillColor: "#1d4ed8", fillOpacity: 1 }).addTo(instance);
          onChangeRef.current(point);
        };
        instance.on("click", clickHandler);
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
      if (map.current) {
        if (clickHandler) map.current.off("click", clickHandler);
        map.current.remove();
        map.current = null;
        marker.current = null;
        leaflet.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const L = leaflet.current;
    if (!instance || !L) return;
    marker.current?.remove();
    marker.current = null;
    if (value) {
      marker.current = L.circleMarker([value.lat, value.lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#1d4ed8", fillOpacity: 1 }).addTo(instance);
    }
  }, [value]);

  async function locateMe() {
    if (!navigator.geolocation) { setError("Este navegador no ofrece ubicación automática. Puedes marcar el punto directamente en el mapa."); return; }
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        onChangeRef.current(point);
        map.current?.setView([point.lat, point.lng], 17);
      },
      () => setError("No se obtuvo tu ubicación. Revisa el permiso del navegador o marca el lugar en el mapa."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function clearPoint() { marker.current?.remove(); marker.current = null; onChangeRef.current(null); }

  return <section className="sm:col-span-2 rounded-xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900">Marca el lugar donde ocurrieron los hechos (opcional)</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">Toca el mapa para colocar el pin, o usa tu ubicación actual. Guardamos una ubicación aproximada del hecho; no la dirección de tu domicilio.</p></div><div className="flex gap-2"><button type="button" onClick={locateMe} disabled={loading} className="btn-secondary">Usar mi ubicación</button>{value && <button type="button" onClick={clearPoint} className="btn-secondary">Quitar pin</button>}</div></div>
    <div ref={host} className="mt-4 h-[360px] w-full rounded-lg bg-slate-100" aria-label="Mapa de OpenStreetMap para elegir el lugar de los hechos" />
    {loading && <p role="status" className="mt-2 text-sm text-slate-500">Cargando mapa…</p>}
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    {value && <p className="mt-2 text-xs text-slate-600">Ubicación seleccionada. Se guarda de forma aproximada para proteger la dirección exacta.</p>}
    <p className="mt-2 text-xs text-slate-500">Los mapas son de OpenStreetMap. <a className="underline" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Informar un problema del mapa</a>.</p>
  </section>;
}
