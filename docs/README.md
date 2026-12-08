# Índice de documentación y entregables

> Los inventarios técnicos se redactaron durante la auditoría inicial del 05/11/2026. Sirven como referencia, pero algunos estados de módulos y verificaciones pueden haber cambiado; no equivalen a una certificación del despliegue actual.

## Documentación técnica

- [`tecnica/ARCHITECTURE.md`](tecnica/ARCHITECTURE.md): arquitectura y componentes.
- [`tecnica/MODULES.md`](tecnica/MODULES.md): módulos y dependencias.
- [`tecnica/API_CONTRACTS.md`](tecnica/API_CONTRACTS.md): funciones Edge y RPC.
- [`tecnica/DATABASE.md`](tecnica/DATABASE.md): esquema, estados y cálculos.
- [`tecnica/ROLES_AND_PERMISSIONS.md`](tecnica/ROLES_AND_PERMISSIONS.md): roles y permisos.
- [`tecnica/SECURITY.md`](tecnica/SECURITY.md): controles y riesgos identificados.

## Operación y validación

- [`operacion/DEPLOYMENT.md`](operacion/DEPLOYMENT.md): configuración y pasos de despliegue; debe contrastarse con Vercel y Supabase actuales.
- [`validacion/TESTING.md`](validacion/TESTING.md): comprobaciones registradas y pruebas pendientes.
- [`tesis/REDISENO_INTELIGENTE_IMPLEMENTACION.md`](tesis/REDISENO_INTELIGENTE_IMPLEMENTACION.md): decisiones de automatización y su relación con las dimensiones de la tesis.

## Entregables de la rúbrica

Esta tabla es un inventario de preparación, no una afirmación de que la evidencia ya se haya producido. Los documentos deben describir resultados reales de la versión identificada; no completar datos de pruebas o validadores por anticipado.

| Entregable | Puntaje | Estado documental actual | Trabajo pendiente |
|---|---:|---|---|
| Versión estable identificada | 2,50 | Parcial | Registrar commit, fecha y versión publicada; reconciliar el estado remoto de Vercel y Supabase. |
| Plan y matriz de pruebas | 1,50 | Parcial | Actualizar casos, requisitos, roles, ambiente, resultados esperados y criterios de aceptación para la versión final. |
| Casos ejecutados y evidencias | 1,50 | Parcial | Ejecutar y registrar los flujos finales con evidencias verificables y datos ficticios. |
| Registro de incidencias y correcciones | 1,00 | Parcial | Convertir hallazgos históricos en una lista vigente con prioridad, resolución y versión corregida. |
| Informe de regresión | 1,50 | Pendiente | Registrar qué se volvió a probar tras cada corrección y sus resultados. |
| Expediente de validación técnica y funcional | 2,00 | Parcial | Consolidar criterios, método, resultados, límites y cambios incorporados. |
| Evaluación con especialistas o usuarios | 1,50 | Pendiente | Aplicar el instrumento aprobado, registrar perfiles y resultados de forma ética y anonimizada. |
| Manual técnico | 1,50 | Pendiente | Documentar arquitectura, requisitos, configuración segura, mantenimiento y recuperación. |
| Manual de usuario | 1,00 | Pendiente | Explicar tareas por rol, flujos, mensajes y manejo de errores. |
| Instalación y configuración | 1,00 | Parcial | Convertir la guía existente en un procedimiento reproducible y verificado para la versión final. |
| Respaldo y contingencia | 1,00 | Pendiente | Definir activos, periodicidad, responsables, restauración y respuesta ante fallos. |
| Protocolo de pretest | 2,00 | Pendiente | Documentar población/muestra, instrumentos, secuencia y análisis según la tesis aprobada. |
| Plan de implementación en Seminario III | 2,00 | Pendiente | Definir actividades, cronograma, responsables, recursos, control y monitoreo. |

Los términos “parcial” y “pendiente” describen únicamente los archivos encontrados al ordenar el repositorio. Antes de la entrega final, sustituye estos estados por referencias a los documentos y evidencias terminados.

## Archivo histórico

`historico/` conserva documentos de auditorías y etapas anteriores para mantener su trazabilidad. No los presentes como evidencia vigente sin revisar su fecha, alcance y consistencia con la versión final.

- [`historico/AUDIT_PHASE_0.md`](historico/AUDIT_PHASE_0.md)
- [`historico/CHANGELOG.md`](historico/CHANGELOG.md)
- [`historico/PHASE_REPORTS.md`](historico/PHASE_REPORTS.md): reporte histórico con afirmaciones de despliegue no verificadas actualmente.
