"use client";
import { useRef, useState, type FormEvent } from "react";
import { staffRpc, uploadResponseFile } from "@/lib/services/staff";
import type { ClaimDetail } from "@/lib/types/staff";
import { loadCatalog } from "@/lib/services/portal";
import { validateFiles } from "@/lib/validation/files";
import { errorMessage } from "@/lib/errors";
import { Feedback } from "./common";

export function ResponseEditor({ detail, reload, canSubmitForApproval = false, approvalRequiresReason = false }: { detail: ClaimDetail; reload: () => void; canSubmitForApproval?: boolean; approvalRequiresReason?: boolean }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const formRef = useRef<HTMLFormElement | null>(null);
  async function persistDraft(form: HTMLFormElement) {
    const values = new FormData(form);
    await staffRpc("rpc_guardar_borrador_respuesta", { p_reclamo_id: detail.resumen.id, p_asunto: values.get("asunto"), p_contenido: values.get("contenido"), p_conclusion: values.get("conclusion") });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; setBusy(true); setError(""); setSuccess("");
    try { await persistDraft(event.currentTarget); setSuccess("Borrador guardado."); reload(); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  async function sendForApproval() {
    const form = formRef.current; if (!form || busy || !form.reportValidity()) return;
    setBusy(true); setError(""); setSuccess("");
    let draftSaved = false;
    try {
      await persistDraft(form);
      draftSaved = true;
      const values = new FormData(form);
      await staffRpc("rpc_ejecutar_accion", { p_reclamo_id: detail.resumen.id, p_accion: "enviar_aprobacion", p_motivo: String(values.get("approval_reason") ?? "").trim() || null, p_datos: {} });
      setSuccess("Respuesta enviada a supervisión para su aprobación. Aún no se ha notificado al ciudadano."); reload();
    } catch (e) { setError(errorMessage(e)); if (draftSaved) reload(); } finally { setBusy(false); }
  }
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; const form = event.currentTarget; const file = new FormData(form).get("archivo"); if (!(file instanceof File)) return; setBusy(true); setError("");
    try { const limits = (await loadCatalog()).limites; const invalid = validateFiles([file], limits); if (invalid) throw new Error(invalid); await uploadResponseFile(detail.resumen.id, file); form.reset(); setSuccess("Documento de respuesta cargado."); reload(); }
    catch (e) { setError(errorMessage(e)); reload(); } finally { setBusy(false); }
  }
  return <div className="space-y-5"><Feedback error={error} success={success} />
    <form ref={formRef} onSubmit={(e) => void save(e)} className="panel space-y-4"><h2 className="text-lg font-bold">Preparar respuesta</h2>
      {detail.respuesta?.comentario_devolucion && <p className="rounded-lg bg-amber-50 p-3 text-sm">Corrección solicitada por supervisión: {detail.respuesta.comentario_devolucion}</p>}
      <label className="block text-sm font-semibold">Asunto<input name="asunto" className="field mt-2" defaultValue={detail.respuesta?.asunto ?? ""} maxLength={500} required /></label>
      <label className="block text-sm font-semibold">Respuesta para el ciudadano<textarea name="contenido" className="field mt-2" rows={10} defaultValue={detail.respuesta?.contenido ?? ""} maxLength={50000} required /></label>
      <label className="block text-sm font-semibold">Conclusión<textarea name="conclusion" className="field mt-2" rows={4} defaultValue={detail.respuesta?.conclusion ?? ""} maxLength={10000} required /></label>
      {canSubmitForApproval && approvalRequiresReason && <label className="block text-sm font-semibold">Nota para supervisión<textarea name="approval_reason" className="field mt-2" rows={3} maxLength={10000} required /></label>}
      <div className="flex flex-wrap gap-3"><button disabled={busy} className="btn-secondary">{busy ? "Guardando…" : "Guardar borrador"}</button>{canSubmitForApproval && <button type="button" disabled={busy} onClick={() => void sendForApproval()} className="btn">{busy ? "Enviando…" : "Guardar y enviar a supervisión"}</button>}</div>
      {canSubmitForApproval && <p className="text-xs text-slate-500">La respuesta solo se comunica al ciudadano después de la aprobación del supervisor.</p>}
    </form>
    {detail.respuesta && <form onSubmit={(e) => void upload(e)} className="panel"><h2 className="font-bold">Adjuntar documento de respuesta</h2><label className="mt-4 block text-sm">Archivo PDF, JPG o PNG<input className="field mt-2" type="file" name="archivo" accept=".pdf,.jpg,.jpeg,.png" required /></label><button className="btn mt-4" disabled={busy}>Cargar documento</button><p className="mt-2 text-xs text-slate-500">Si la carga falla, recupera el archivo pendiente desde Documentos.</p></form>}
  </div>;
}
