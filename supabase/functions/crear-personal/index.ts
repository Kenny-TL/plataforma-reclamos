import { adminClient } from "../_shared/supabase.ts";
import { corsHeaders, json, serve, requiredEnv } from "../_shared/http.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!jwt) return json({ error: "Sesión requerida" }, 401);

    const admin = adminClient();
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData.user) return json({ error: "Sesión no válida" }, 401);
    const { data: profile, error: profileError } = await admin.from("perfiles")
      .select("rol,activo").eq("id", authData.user.id).maybeSingle();
    if (profileError || !profile || profile.rol !== "administrador" || profile.activo !== true) {
      return json({ error: "Solo un administrador activo puede dar de alta personal" }, 403);
    }

    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    if (body.accion && !["invitar", "recuperar"].includes(body.accion)) return json({ error: "Acción no válida." }, 400);
    const redirectTo = requiredEnv("CORS_ALLOWED_ORIGIN").split(",")[0].trim() + "/auth/establecer-clave";
    if (body.accion === "recuperar") {
      if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: "Correo no válido." }, 400);
      const { data: target } = await admin.from("perfiles").select("id").eq("email", email).maybeSingle();
      if (!target) return json({ error: "Perfil no encontrado." }, 404);
      const { error } = await admin.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return json({ error: "No se pudo enviar el enlace de recuperación." }, 400);
      await admin.from("auditoria").insert({ tabla: "perfiles", registro_id: target.id, operacion: "RECOVERY", accion: "solicitar_recuperacion", usuario_id: authData.user.id, rol: "administrador" });
      return json({ ok: true, mensaje: "Recuperación solicitada. No modifica permisos ni activa la cuenta." });
    }
    const nombres = String(body.nombres ?? "").trim();
    const apellidos = String(body.apellidos ?? "").trim();
    const rol = String(body.rol ?? "");
    const allowedRoles = ["mesa_partes", "responsable_area", "supervisor", "administrador"];
    if (!/^\S+@\S+\.\S+$/.test(email) || !nombres || !apellidos || nombres.length > 150 || apellidos.length > 150 || !allowedRoles.includes(rol)) {
      return json({ error: "Completa nombres, apellidos, correo y un rol válido." }, 400);
    }
    let areaId: number | null = null;
    if (rol === "responsable_area") {
      const rawAreaId = body.area_id;
      if (!Number.isSafeInteger(rawAreaId) || rawAreaId < 1) return json({ error: "Selecciona el área responsable." }, 400);
      areaId = rawAreaId;
      const { data: area, error: areaError } = await admin.from("areas").select("id").eq("id", areaId).eq("activa", true).maybeSingle();
      if (areaError || !area) return json({ error: "El área seleccionada no existe o está inactiva." }, 400);
    }
    // Solo un administrador autenticado puede elegir el rol. El perfil se crea
    // por el trigger de Auth y se configura enseguida mediante service_role.
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { nombres, apellidos },
      redirectTo,
    });
    if (error) {
      const authCode = typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
      const message = String(error.message ?? "");
      if (authCode === "over_email_send_rate_limit" || /email rate limit exceeded/i.test(message)) {
        return json({
          error: "Supabase Auth alcanzó el límite de correos. Espera y vuelve a intentarlo, o configura SMTP personalizado en Authentication > SMTP.",
          code: "over_email_send_rate_limit",
        }, 429);
      }
      if (authCode === "email_address_not_authorized") {
        return json({ error: "El proveedor de correo de Supabase no permite enviar a esta dirección. Configura SMTP personalizado para producción.", code: authCode }, 400);
      }
      return json({ error: message }, 400);
    }
    if (!data.user?.id) return json({ error: "Supabase no devolvió la cuenta invitada." }, 502);
    const { data: configured, error: configError } = await admin.from("perfiles")
      .update({ nombres, apellidos, rol, area_id: areaId, activo: true })
      .eq("id", data.user.id).select("id").maybeSingle();
    if (configError || !configured) {
      console.error("crear-personal: profile assignment failed", configError?.code ?? "profile_not_found");
      return json({ error: "La invitación se envió, pero no se pudo terminar la asignación. Busca la cuenta en Personal municipal y completa su perfil.", user_id: data.user.id, code: "profile_assignment_failed" }, 500);
    }
    await admin.from("auditoria").insert({ tabla: "perfiles", registro_id: data.user.id, operacion: "INVITE", accion: "invitar_personal_" + rol, usuario_id: authData.user.id, rol: "administrador" });
    return json({
      ok: true,
      mensaje: "Invitación enviada con rol y acceso configurados.",
      user_id: data.user?.id,
      email: data.user?.email,
      perfil: { rol, activo: true, area_id: areaId },
    }, 201);
  } catch (error) {
    console.error("crear-personal:", error instanceof Error ? error.name : "Error");
    return json({ error: "No se pudo enviar la invitación." }, 500);
  }
});
