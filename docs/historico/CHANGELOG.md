# Historial de cambios

## 08/12/2026 — Derivación asistida y simplificación del flujo

- Integrada la sugerencia de área por reglas vigentes con confirmación manual de Mesa y alternativa manual si no hay sugerencia.
- Unificadas la redacción y el envío a supervisión en la vista de gestión; se conserva el motivo exigido por la transición y la aprobación obligatoria del supervisor.
- Retiradas las confirmaciones de navegador de las acciones ordinarias y reemplazado el prompt de reasignación por un formulario accesible.
- La bandeja ordena inicialmente por vencimiento próximo; los reportes muestran pendientes, antigüedad en días calendario y distribución de intensidad por zona.
- Añadidos el catálogo administrable de zonas, la FK opcional al reclamo, la función de indicadores territoriales y el alta de reclamos con zona opcional.
- Pendiente: aplicar la migración en Supabase, desplegar `portal-ciudadano` y publicar el frontend en ese orden; cargar los sectores oficiales y contrastar el esquema remoto.

- Leaflet/OpenStreetMap añadido al registro con ubicación opcional del hecho; el panel muestra intensidad con coordenadas aproximadas agrupadas. Subcategoría se oculta del formulario, detalle y CSV, conservando la columna para registros históricos.
- Pendiente: aplicar `202612080002_google_maps_incident_coordinates.sql`, desplegar `portal-ciudadano` y publicar el frontend. No se necesita API key; el uso de mosaicos OSM debe cumplir la política publicada.
- Simplificada la invitación de personal: en el mismo formulario se define el rol y el área cuando es responsable; el perfil queda habilitado y la persona completa el acceso desde el correo.
- Añadido «Mi perfil» para editar nombres y apellidos propios mediante una RPC; rol, área, estado y correo permanecen protegidos. Pendiente aplicar `202612080003_self_profile_edit.sql` y desplegar `crear-personal`.

## 05/11/2026 — Fase 0, auditoría y documentación

- Creado informe con alcance, evidencia, contradicciones C01–C06, hallazgos H01–H12 y propuesta de fases 1–13.
- Documentados arquitectura, módulos, cuatro roles, esquema local, estados, contratos Edge/RPC, seguridad, pruebas y preparación de despliegue.
- Actualizado README con estado real e índice documental.
- Verificados lint, TypeScript y build; build necesitó repetición fuera del sandbox tras `spawn EPERM`.
- Verificados HTTP de producción local, catálogos reales y rechazos remotos sin identidad/sesión/CAPTCHA; sin crear datos de negocio.
- Conservados cambios locales previos de autenticación, dependencias y página pública. No se implementaron funciones, cambiaron dependencias, ejecutaron SQL, modificaron migraciones, desplegaron Edge, crearon usuarios ni enviaron notificaciones.

La base remota, RLS, Storage, Auth/SMTP, Resend y jobs no se certificaron administrativamente. Fase 1 pendiente de autorización expresa del solicitante. El detalle y las limitaciones de las pruebas están en [TESTING.md](../validacion/TESTING.md).
