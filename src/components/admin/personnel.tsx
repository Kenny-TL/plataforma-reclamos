"use client";
import { useCallback, useState, type FormEvent } from "react";
import { useRemote } from "@/hooks/use-remote";
import { listProfiles, staffCatalogs, staffRpc, inviteStaff, resetStaffAccess } from "@/lib/services/staff";
import { STAFF_ROLE_LABELS, STAFF_ROLES } from "@/lib/auth/roles";
import type { Profile } from "@/lib/types/staff";
import { errorMessage } from "@/lib/errors";
import { Badge, Empty, Feedback, PageHeading, Pager, RemoteState } from "./common";

export function Personnel({ currentId, admin }: { currentId: string; admin: boolean }) {
  const [page, setPage] = useState(0); const [editing, setEditing] = useState<Profile | null>(null); const [editingRole, setEditingRole] = useState(""); const [inviteRole, setInviteRole] = useState("mesa_partes"); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const remote = useRemote(useCallback(() => listProfiles(page), [page])); const catalog = useRemote(staffCatalogs);
  async function submit(event: FormEvent<HTMLFormElement>, invite: boolean) {
    event.preventDefault(); if (busy) return; const element = event.currentTarget; const form = new FormData(element);
    const role = String(form.get("rol") ?? "");
    const areaId = form.get("area_id") ? Number(form.get("area_id")) : null;
    if (invite && role === "responsable_area" && areaId === null) { setError("Selecciona el área de la persona responsable."); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      if (invite) {
        await inviteStaff(String(form.get("email")).trim(), String(form.get("nombres")).trim(), String(form.get("apellidos")).trim(), role, role === "responsable_area" ? areaId : null);
        const areaName = catalog.data?.areas.find((a) => a.id === areaId)?.nombre;
        setSuccess(`Invitación enviada. El perfil queda habilitado como ${STAFF_ROLE_LABELS[role as keyof typeof STAFF_ROLE_LABELS]}${areaName ? ` · ${areaName}` : ""}. La persona debe aceptar el correo y crear su contraseña.`);
        setInviteRole("mesa_partes");
      } else if (editing) {
        if (role === "responsable_area" && areaId === null) { setError("Selecciona el área de la persona responsable."); setBusy(false); return; }
        await staffRpc("rpc_actualizar_personal", { p_id: editing.id, p_nombres: String(form.get("nombres")).trim(), p_apellidos: String(form.get("apellidos")).trim(), p_rol: role, p_area_id: role === "responsable_area" ? areaId : null, p_activo: form.get("activo") === "on" });
        setSuccess("Perfil actualizado.");
      }
      setEditing(null); setEditingRole(""); element.reset(); remote.reload();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  async function recover(email: string) {
    if (busy || !window.confirm("¿Enviar un enlace de recuperación de acceso a " + email + "?")) return;
    setBusy(true); setError(""); setSuccess("");
    try { await resetStaffAccess(email); setSuccess("Solicitud de recuperación enviada. El estado y rol del perfil no cambian."); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  return <><PageHeading title="Personal municipal" description="Invita a una persona y define su rol en el mismo paso. El rol determina sus acciones; el área solo limita los expedientes del responsable de área." /><Feedback error={error} success={success} />
    {admin && <details className="panel mb-5" open><summary className="cursor-pointer font-bold">Invitar personal municipal</summary><form onSubmit={(e) => void submit(e, true)} className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm">Nombres<input name="nombres" className="field mt-2" maxLength={150} required /></label><label className="text-sm">Apellidos<input name="apellidos" className="field mt-2" maxLength={150} required /></label><label className="text-sm sm:col-span-2">Correo de la cuenta<input name="email" type="email" className="field mt-2" maxLength={254} autoComplete="email" required /></label>
      <label className="text-sm">Rol de acceso<select name="rol" className="field mt-2" value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} required>{STAFF_ROLES.map((role) => <option key={role} value={role}>{STAFF_ROLE_LABELS[role]}</option>)}</select></label>
      {inviteRole === "responsable_area" && <label className="text-sm">Área a cargo<select name="area_id" className="field mt-2" defaultValue="" required disabled={catalog.loading || !catalog.data?.areas.some((a) => a.activa)}><option value="">Selecciona un área</option>{catalog.data?.areas.filter((a) => a.activa).map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}</select></label>}
      <p className="rounded-lg bg-blue-50 p-3 text-sm leading-6 text-blue-950 sm:col-span-2"><strong>Rol:</strong> define las funciones disponibles. <strong>Área:</strong> se solicita solo para un responsable y define qué expedientes puede atender. La persona recibirá un enlace para aceptar la invitación y crear su contraseña.</p>
      {inviteRole === "responsable_area" && !catalog.data?.areas.some((a) => a.activa) && <p role="alert" className="text-sm text-amber-800 sm:col-span-2">Primero crea y activa un área en Configuración.</p>}
      <button className="btn sm:col-span-2" disabled={busy || catalog.loading || (inviteRole === "responsable_area" && !catalog.data?.areas.some((a) => a.activa))}>{busy ? "Enviando invitación…" : "Enviar invitación y asignar acceso"}</button></form></details>}
    <RemoteState loading={remote.loading} error={remote.error} retry={remote.reload} /><RemoteState loading={catalog.loading} error={catalog.error} retry={catalog.reload} />
    {remote.data && <section className="panel"><p className="mb-4 text-sm text-slate-600">«Habilitado» indica que la administración autorizó el perfil. La persona invitada todavía debe aceptar el correo para iniciar sesión.</p><div className="overflow-x-auto"><table className="w-full"><thead><tr>{["Personal", "Rol", "Área", "Perfil", "Acceso"].map((h) => <th className="table-cell" key={h}>{h}</th>)}</tr></thead><tbody>{remote.data.rows.map((p) => <tr key={p.id}><td className="table-cell"><p className="font-semibold">{p.nombres} {p.apellidos}</p><p className="mt-1 text-xs text-slate-500">{p.email}</p></td><td className="table-cell">{STAFF_ROLE_LABELS[p.rol]}</td><td className="table-cell">{catalog.data?.areas.find((a) => a.id === p.area_id)?.nombre ?? "No aplica"}</td><td className="table-cell"><Badge warning={!p.activo}>{p.activo ? "Habilitado" : "Inactivo"}</Badge></td><td className="table-cell">{admin && p.id !== currentId && <button className="btn-secondary" onClick={() => { setEditing(p); setEditingRole(p.rol); }} disabled={busy}>Administrar acceso</button>}</td></tr>)}</tbody></table></div>{!remote.data.rows.length && <Empty />}<Pager page={page} total={remote.data.total} onChange={setPage} /></section>}
    {editing && admin && <form key={editing.id} onSubmit={(e) => void submit(e, false)} className="panel mt-5 space-y-4"><h2 className="font-bold">Editar acceso: {editing.email}</h2><label className="block text-sm">Nombres<input className="field mt-2" name="nombres" required maxLength={150} defaultValue={editing.nombres} /></label><label className="block text-sm">Apellidos<input className="field mt-2" name="apellidos" required maxLength={150} defaultValue={editing.apellidos} /></label>
      <button type="button" className="btn-secondary" disabled={busy} onClick={() => recover(editing.email)}>Enviar enlace de recuperación</button>
      <fieldset disabled={busy} className="space-y-4"><label className="block text-sm">Rol<select className="field mt-2" name="rol" value={editingRole || editing.rol} onChange={(event) => setEditingRole(event.target.value)}>{STAFF_ROLES.map((r) => <option key={r} value={r}>{STAFF_ROLE_LABELS[r]}</option>)}</select></label>{(editingRole || editing.rol) === "responsable_area" && <label className="block text-sm">Área a cargo<select className="field mt-2" name="area_id" defaultValue={editing.area_id ?? ""} required disabled={!catalog.data?.areas.some((a) => a.activa)}><option value="">Selecciona un área</option>{catalog.data?.areas.filter((a) => a.activa).map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>}<label className="flex gap-2 text-sm"><input type="checkbox" name="activo" defaultChecked={editing.activo} />Perfil habilitado</label></fieldset>
      <p className="text-xs text-slate-500">El rol controla qué acciones puede realizar la persona. El área acota los expedientes que ve un responsable. Para tus nombres, entra a Mi perfil.</p>
      <div className="flex gap-2"><button className="btn" disabled={busy || ((editingRole || editing.rol) === "responsable_area" && !catalog.data?.areas.some((a) => a.activa))}>Guardar cambios</button><button type="button" className="btn-secondary" onClick={() => { setEditing(null); setEditingRole(""); }}>Cancelar</button></div>
    </form>}
  </>;
}
