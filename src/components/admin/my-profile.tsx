"use client";

import { useState, type FormEvent } from "react";
import { updateOwnProfile } from "@/lib/services/staff";
import { errorMessage } from "@/lib/errors";
import type { StaffProfile } from "@/lib/auth/staff";
import { STAFF_ROLE_LABELS } from "@/lib/auth/roles";
import { Feedback, PageHeading } from "./common";

export function MyProfile({ profile }: { profile: StaffProfile }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(""); setSuccess("");
    try {
      await updateOwnProfile(String(form.get("nombres") ?? "").trim(), String(form.get("apellidos") ?? "").trim());
      setSuccess("Tus datos personales se actualizaron.");
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  return <><PageHeading title="Mi perfil" description="Actualiza tus nombres y apellidos. El correo de acceso, tu rol y el área asignada están protegidos." /><Feedback error={error} success={success} />
    <form onSubmit={(event) => void save(event)} className="panel max-w-2xl space-y-5">
      <label className="block text-sm font-semibold">Nombres<input name="nombres" className="field mt-2" maxLength={150} required defaultValue={profile.nombres} autoComplete="given-name" /></label>
      <label className="block text-sm font-semibold">Apellidos<input name="apellidos" className="field mt-2" maxLength={150} required defaultValue={profile.apellidos} autoComplete="family-name" /></label>
      <label className="block text-sm font-semibold">Correo de acceso<input className="field mt-2 bg-slate-50" value={profile.email} readOnly /></label>
      <div className="rounded-xl bg-slate-50 p-4 text-sm"><p><span className="font-semibold">Rol:</span> {STAFF_ROLE_LABELS[profile.rol]}</p><p className="mt-2"><span className="font-semibold">Área:</span> {profile.area_nombre ?? "No aplica para tu rol"}</p><p className="mt-3 text-xs leading-5 text-slate-600">Solo administración puede modificar roles, áreas y estado de acceso. Si cambiaste de área o función, solicita la actualización al administrador.</p></div>
      <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar mis datos"}</button>
    </form>
  </>;
}
