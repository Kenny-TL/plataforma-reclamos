"use client";
import { useRef, useState, type FormEvent } from "react";
import { staffRpc, suggestedArea } from "@/lib/services/staff";
import type { ClaimDetail, StaffCatalogs } from "@/lib/types/staff";
import type { StaffRole } from "@/lib/auth/roles";
import { errorMessage } from "@/lib/errors";
import { Feedback } from "./common";

type Resolution = { id: string; approve: boolean } | null;

export function ClaimActions({ detail, catalog, role, reload }: { detail: ClaimDetail; catalog: StaffCatalogs; role: StaffRole; reload: () => void }) {
  const [action, setAction] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const [suggestedAreaId, setSuggestedAreaId] = useState<number | null>(null); const [selectedAreaId, setSelectedAreaId] = useState(""); const [suggestionLoading, setSuggestionLoading] = useState(false); const [suggestionError, setSuggestionError] = useState("");
  const [resolution, setResolution] = useState<Resolution>(null);
  const suggestionRequest = useRef(0);
  const selected = detail.acciones.find((a) => a.accion === action); const id = detail.resumen.id;
  const visibleActions = detail.acciones.filter((item) => item.accion !== "enviar_aprobacion" && !(role === "responsable_area" && item.accion === "elaborar_respuesta"));

  async function chooseAction(value: string) {
    const request = ++suggestionRequest.current;
    setAction(value); setSuggestedAreaId(null); setSelectedAreaId(""); setSuggestionError("");
    if (value !== "derivar") { setSuggestionLoading(false); return; }
    setSuggestionLoading(true);
    try {
      const areaId = await suggestedArea(detail.resumen.categoria_id);
      if (request !== suggestionRequest.current) return;
      setSuggestedAreaId(areaId);
      if (areaId && catalog.areas.some((area) => area.id === areaId && area.activa && area.id !== detail.resumen.area_id)) setSelectedAreaId(String(areaId));
    } catch (e) { if (request === suggestionRequest.current) setSuggestionError(errorMessage(e)); }
    finally { if (request === suggestionRequest.current) setSuggestionLoading(false); }
  }

  async function run(event: FormEvent<HTMLFormElement>, mode: "action" | "note" | "manual") {
    event.preventDefault(); if (busy) return; const form = event.currentTarget; const values = new FormData(form);
    setBusy(true); setError(""); setSuccess("");
    try {
      if (mode === "note") await staffRpc("rpc_registrar_actuacion", { p_reclamo_id: id, p_texto: values.get("texto") });
      else if (mode === "manual") await staffRpc("rpc_registrar_notificacion_manual", { p_reclamo_id: id, p_canal: values.get("canal"), p_detalle: values.get("detalle"), p_tipo: "respuesta" });
      else {
        const data: Record<string, unknown> = {};
        if (action === "confirmar_categoria") data.categoria_id = Number(values.get("categoria_id"));
        if (action === "derivar") data.area_id = Number(values.get("area_id"));
        if (action === "registrar_observacion") data.texto = values.get("texto");
        if (action === "solicitar_reasignacion" && values.get("area_sugerida_id")) data.area_sugerida_id = Number(values.get("area_sugerida_id"));
        await staffRpc("rpc_ejecutar_accion", { p_reclamo_id: id, p_accion: action, p_motivo: values.get("motivo") || null, p_datos: data });
      }
      setSuccess("Operación registrada."); form.reset(); setAction(""); setSelectedAreaId(""); reload();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }

  async function resolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!resolution || busy) return;
    const form = event.currentTarget; const reason = String(new FormData(form).get("reason") ?? "").trim();
    if (!reason) { setError("Escribe el motivo de la resolución para continuar."); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      await staffRpc("rpc_resolver_reasignacion", { p_reasignacion_id: resolution.id, p_aprobar: resolution.approve, p_motivo: reason });
      setResolution(null); setSuccess(resolution.approve ? "Reasignación aprobada." : "Reasignación rechazada."); reload();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }

  return <div className="space-y-5"><Feedback error={error || suggestionError} success={success} />
    <form onSubmit={(e) => void run(e, "action")} className="panel space-y-4"><h2 className="text-lg font-bold">Acciones del expediente</h2><label className="block text-sm font-semibold">¿Qué necesitas hacer?<select className="field mt-2" required value={action} onChange={(e) => void chooseAction(e.target.value)}><option value="">Selecciona una acción</option>{visibleActions.map((a) => <option key={a.accion} value={a.accion}>{a.etiqueta}</option>)}</select></label>
      {selected && <><p className="text-sm text-slate-600">{selected.ayuda}</p>
        {action === "derivar" && <>
          <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{suggestionLoading ? "Buscando una regla de derivación…" : suggestedAreaId ? `Sugerencia automática: ${catalog.areas.find((area) => area.id === suggestedAreaId)?.nombre ?? "área no disponible"}. Revisa y confirma antes de derivar.` : suggestionError ? "No se pudo consultar la sugerencia. Puedes seleccionar el área manualmente." : "No hay una regla vigente para esta categoría. Selecciona el área responsable."}</p>
          <label className="block text-sm font-semibold">Área de destino<select className="field mt-2" name="area_id" required value={selectedAreaId} onChange={(e) => setSelectedAreaId(e.target.value)}><option value="">Selecciona un área activa</option>{catalog.areas.filter((a) => a.activa && a.id !== detail.resumen.area_id).map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
        </>}
        {action === "confirmar_categoria" && <label className="block text-sm font-semibold">Categoría<select className="field mt-2" name="categoria_id" required defaultValue={detail.resumen.categoria_id}>{catalog.categorias.filter((c) => c.activa).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>}
        {action === "solicitar_reasignacion" && <label className="block text-sm font-semibold">Área sugerida<select className="field mt-2" name="area_sugerida_id"><option value="">Sin sugerencia</option>{catalog.areas.filter((a) => a.activa).map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>}
        {action === "registrar_observacion" && <label className="block text-sm font-semibold">Información que debe subsanar el ciudadano<textarea className="field mt-2" name="texto" rows={4} maxLength={10000} required /></label>}
        {(selected.requiere_motivo || action === "derivar") && <label className="block text-sm font-semibold">Motivo{action === "derivar" || selected.requiere_motivo ? " *" : ""}<textarea className="field mt-2" name="motivo" rows={3} maxLength={10000} required={action === "derivar" || selected.requiere_motivo} /></label>}
        <button disabled={busy || suggestionLoading} className="btn">{busy ? "Guardando…" : selected.etiqueta}</button>
      </>}{!detail.acciones.length && <p className="text-sm text-slate-500">No hay acciones disponibles para tu rol en este estado.</p>}
    </form>
    {["responsable_area", "supervisor"].includes(role) && <form onSubmit={(e) => void run(e, "note")} className="panel"><h2 className="font-bold">Registrar avance interno</h2><label className="mt-3 block text-sm">Descripción<textarea className="field mt-2" name="texto" rows={4} maxLength={10000} required /></label><p className="mt-2 text-xs text-slate-500">Esta nota no se muestra al ciudadano.</p><button className="btn mt-4" disabled={busy}>Guardar avance</button></form>}
    {["mesa_partes", "supervisor"].includes(role) && <>
      {detail.reasignaciones.filter((r) => r.estado === "pendiente").map((r) => <section key={r.id} className="panel"><h2 className="font-bold">Reasignación pendiente</h2><p className="mt-2 whitespace-pre-wrap text-sm">{r.motivo}</p>{resolution?.id === r.id ? <form onSubmit={(e) => void resolve(e)} className="mt-4 space-y-3"><label className="block text-sm font-semibold">Motivo de la resolución<textarea className="field mt-2" name="reason" rows={3} required maxLength={10000} /></label><div className="flex gap-3"><button disabled={busy} className="btn">{resolution.approve ? "Confirmar aprobación" : "Confirmar rechazo"}</button><button type="button" disabled={busy} onClick={() => setResolution(null)} className="btn-secondary">Cancelar</button></div></form> : <div className="mt-4 flex gap-3"><button disabled={busy} onClick={() => setResolution({ id: r.id, approve: true })} className="btn">Aprobar</button><button disabled={busy} onClick={() => setResolution({ id: r.id, approve: false })} className="btn-secondary">Rechazar</button></div>}</section>)}
      {detail.resumen.estado_codigo === "respondido" && <form onSubmit={(e) => void run(e, "manual")} className="panel"><h2 className="font-bold">Registrar comunicación por canal alterno</h2><p className="mt-2 text-sm text-slate-600">Registra una comunicación que ya realizaste para dejar constancia de la entrega de la respuesta.</p><label className="mt-4 block text-sm">Canal<select name="canal" className="field mt-2"><option value="telefono">Teléfono</option><option value="presencial">Presencial</option><option value="otro">Otro</option></select></label><label className="mt-4 block text-sm">Constancia o detalle<textarea name="detalle" className="field mt-2" required rows={3} maxLength={10000} /></label><button className="btn mt-4" disabled={busy}>Registrar comunicación</button></form>}
    </>}
  </div>;
}
