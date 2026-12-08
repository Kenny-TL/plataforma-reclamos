# Módulos y dependencias

Inventario al 05/11/2026. Backend local no equivale a ejecución certificada. Evidencia en [TESTING.md](../validacion/TESTING.md).

| Módulo | Frontend actual | Backend local reutilizable | Pendiente/dependencia |
|---|---|---|---|
| Registro | Formulario, pin opcional con Leaflet/OpenStreetMap y confirmación; sin subcategoría | Edge portal y RPC registro con ubicación aproximada | Aplicar migraciones y publicar Edge/frontend; OSM tiles sujetos a política de uso |
| Anexos ciudadanos | Selección/validación/subida secuencial | Edge anexos y Storage | Reintentos sin duplicar reclamo; H02/H03 |
| Seguimiento | Historial, área, observación, respuesta y descarga | RPC consulta y ruta segura | Consulta DNI+código, descarga y expiración reales |
| Subsanación | Solo muestra observación | Edge subsanar y RPC | Crear formulario; confirmar límite acumulado |
| Auth | Login/logout, invitación y recuperación por enlace, establecimiento de contraseña, guard | Auth, perfiles y Edge crear-personal | Verificar SMTP, redirect allowlist y confirmación con el proyecto Auth real |
| Usuarios | Invitación con rol y área aplicable en un solo formulario; perfil propio edita nombres/apellidos; administración cambia acceso | crear-personal, rpc_actualizar_personal y rpc_actualizar_mi_perfil | Aplicar migración 202612080003 y desplegar Edge; correo depende del SMTP de Auth |
| Roles/permisos | Constante de cuatro roles | Enum, RLS, transiciones | Sin catálogo granular editable; no inventarlo |
| Dashboard | Indicadores, seguimiento de pendientes, mapa de intensidad con Leaflet/OpenStreetMap | rpc_indicadores_v2, rpc_indicadores_territoriales y rpc_puntos_mapa_reclamos | Aplicar migraciones 202612080001 y 202612080002; OSM tiles sujetos a política de uso |
| Reclamos | Bandeja y detalle; orden inicial por vencimiento próximo | v_bandeja_reclamos y rpc_detalle_reclamo | Validar valores, autorizaciones y plazos en Supabase remoto |
| Derivación | Recomendación basada en reglas activas; confirmación humana | rpc_sugerir_area y rpc_ejecutar_accion | Reglas deben estar configuradas; sistema falla a selección manual |
| Atención/respuesta | Gestión unificada; borrador y envío a supervisión en el mismo panel | Actuaciones, borrador, anexos y transiciones existentes | La aprobación del supervisor sigue siendo obligatoria |
| Estados/plazos | Estado público | 15 estados, transiciones y días hábiles | Botones según contrato; sin estados nuevos |
| Notificaciones | Sin implementar | Worker, cola, reintentos y canal manual | Proveedor/remitente/cron e idempotencia; SMS apagado |
| Reportes | Sin implementar | Indicadores y exportación tabular | CSV/Excel/PDF y lotes; sin datos ficticios |
| Auditoría | Sin implementar | Triggers y tablas inmutables | Resolver visibilidad por rol |
| Configuración | Áreas, categorías, zonas, reglas, parámetros, feriados, plantillas | RLS, auditoría y tablas existentes más zonas_reclamo | Registrar nombres oficiales de sectores antes de usar el mapa |
| Seguridad | Controles iniciales | RLS/checks/RPC/Storage | Verificación remota y matriz por rol/área |
| UX | Portal responsive, labels, cargas/alertas | No aplica | Idioma HTML/metadata, teclado/móvil y coherencia |
| Inteligencia | Sugerencia de derivación y priorización por plazo | Reglas deterministas categoría→área y v_plazos | Automatización explicable; no usa aprendizaje automático |

Dependencia principal: contratos confirmados → servicios/tipos → auth/permisos → bandeja/detalle → derivación → atención/respuesta → subsanación → notificaciones → reportes → auditoría/configuración → pruebas/despliegue autorizado. Dashboard y personal dependen de auth. Revisar seguridad antes de cualquier módulo afectado; conservar procedimientos existentes. Plan detallado en [AUDIT_PHASE_0.md](../historico/AUDIT_PHASE_0.md).
