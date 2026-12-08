# Especificación de implementación: plataforma inteligente de reclamos

**Estado:** cambios implementados en el repositorio local. La migración aún no está aplicada en Supabase y la Edge Function actualizada aún no está desplegada; no equivale a una verificación del esquema remoto.
## 1. Objetivo y relación con la tesis

La tesis evalúa el efecto de la plataforma en tres dimensiones de la atención: tiempo, registro correcto y satisfacción ciudadana. La plataforma define su componente inteligente mediante reglas y automatización del flujo; por ello, la primera versión debe ofrecer automatización explicable y supervisable, sin afirmar que usa aprendizaje automáatico.

La implementación debe facilitar el trabajo del personal y producir datos para evaluar los indicadores de la tesis:

1. Recomendar categoría y área de destino usando las reglas de derivación existentes.
2. Priorizar la bandeja según vencimiento, antigüedad y estado del expediente.
3. Simplificar las vistas de atención y respuesta, manteniendo la aprobación obligatoria del supervisor.
4. Presentar métricas agregadas y una distribución de reclamos por zona municipal.
5. Registrar eventos suficientes para calcular tiempos, calidad de registro y correcciones sin excluir expedientes pendientes.

## 2. Inventario del proyecto que se reutiliza

- `src/components/admin/claim-actions.tsx`: acciones, derivación, observaciones y motivos. Actualmente pide confirmación del navegador en cada operación y usa un prompt para resolver reasignaciones.
- `src/components/admin/response-editor.tsx`: edición y guardado del borrador de respuesta.
- `src/components/admin/claim-detail.tsx`: pestañas separadas para respuesta y acciones.
- `src/components/admin/claim-list.tsx` y `src/lib/services/staff.ts`: bandeja y consultas del personal.
- `src/components/admin/reports.tsx`: indicadores y gráficos actuales.
- `src/components/claim-form.tsx`: registro ciudadano; actualmente solicita la ubicación como texto.
- `supabase/migrations/`: historial local de cambios SQL.
- `rpc_sugerir_area(p_categoria_id)` y las reglas `reglas_derivacion`: ya aparecen en los SQL originales; el flujo actual del frontend no usa la sugerencia al derivar.
- `rpc_ejecutar_accion`, `rpc_resolver_reasignacion`, `rpc_guardar_borrador_respuesta` y `rpc_indicadores_v2`: operaciones backend existentes documentadas en el repositorio. Antes de modificar o desplegar, contrastar firmas, políticas y migraciones con el proyecto Supabase real.

## 3. Flujo de trabajo propuesto

### Mesa de Atención

1. La bandeja muestra primero reclamos próximos a vencer y vencidos; también permite filtrar por estado, área y categoría.
2. Al clasificar, el sistema consulta la regla de derivación para recomendar un área. Muestra el nombre del área y una explicación breve, por ejemplo: «Regla vigente para la categoría seleccionada».
3. La persona de Mesa confirma la recomendación o elige otra área. El backend valida de nuevo el rol, la transición, el área activa y registra la derivación en la transacción autorizada.
4. Si no hay regla aplicable, se informa «Sin sugerencia automática» y se permite la selección manual autorizada.

### Responsable de área

1. Un único espacio de trabajo agrupa resumen, historial, avances y respuesta.
2. El responsable registra avances internos cuando sean necesarios, guarda el borrador y lo envía a supervisión desde el mismo espacio.
3. El envío a supervisión no publica ni notifica la respuesta al ciudadano.

### Supervisor

1. Una cola separada reúne las respuestas pendientes de aprobación.
2. El supervisor puede aprobar o devolver para corrección. La devolución exige observación; la aprobación sigue siendo obligatoria antes de comunicar la respuesta.
3. Las acciones ordinarias no muestran confirmaciones repetitivas. Las confirmaciones se reservan para acciones irreversibles o con consecuencias excepcionales.

**Regla de diseño:** simplificar la interfaz no cambia ni omite las transiciones de base de datos. Los botones se derivan de `rpc_detalle_reclamo.acciones`; cada RPC vuelve a comprobar rol, área y estado. No introducir estados paralelos en el frontend.

## 4. Cambios de frontend

### Derivación recomendada

- En `src/components/admin/claim-actions.tsx`, cuando Mesa confirme categoría o prepare una derivación, solicitar la sugerencia a `rpc_sugerir_area` usando la categoría confirmada.
- Presentar la sugerencia como selección inicial, no como asignación silenciosa. Permitir corrección manual y mostrar el caso sin regla.
- Evitar llamar a la RPC de sugerencia si no hay categoría válida; manejar error y continuar con selección manual.
- Mantener el guardado final mediante la acción autorizada `rpc_ejecutar_accion`.

### Interfaz de atención

- En `src/components/admin/claim-detail.tsx`, convertir las pestañas de respuesta y acciones en un flujo de trabajo contextual por rol y estado.
- Reutilizar `ResponseEditor` para «Guardar borrador» y «Enviar a supervisión» en el mismo panel, mostrando claramente el estado de aprobación.
- Mantener observaciones y datos de ciudadanos sujetos a los permisos actuales. No revelar al responsable de área información personal que hoy no puede consultar.
- Sustituir `window.prompt` por un formulario accesible dentro de la vista al aprobar/rechazar reasignaciones; pedir motivo solo cuando el backend lo requiera.
- Quitar la confirmación genérica de cada guardado rutinario; conservar mensajes de éxito/error y bloqueo durante el envío.

### Bandeja y alertas

- En `src/components/admin/claim-list.tsx`, destacar «Vencido» y «Por vencer» visualmente y ordenar por urgencia, respetando el filtro y paginación actuales.
- La urgencia se calcula a partir de `v_plazos`/`dias_restantes` o del dato equivalente ya expuesto por la vista; no recalcular plazos legales en el navegador.

### Tablero territorial

- Añadir al formulario un mapa Leaflet con mosaicos OpenStreetMap para marcar opcionalmente el lugar de los hechos; mantener el campo descriptivo obligatorio y no pedir la ubicación del domicilio.
- Guardar latitud y longitud redondeadas a 3 decimales mediante la RPC de registro, sin aceptar escrituras ciudadanas directas a la tabla.
- En reportes, mostrar intensidad sobre la base OpenStreetMap con celdas aproximadas de alrededor de 1 km. La RPC agrega los puntos y devuelve solo coordenadas aproximadas y conteos, sin DNI, domicilio, código ni identificador del reclamo.
- Mantener las zonas municipales como filtro/dato opcional si el catálogo oficial está aprobado. Los expedientes sin coordenadas se cuentan por separado; no se les asigna una ubicación inventada.
- Usar overlays de círculos Leaflet. Los mosaicos estándar de OpenStreetMap no requieren una API key; mantener atribución visible, referer de origen y respetar caché y la política de mosaicos. No precargar áreas ni descargar mosaicos masivamente.

### Formulario ciudadano

- En `src/components/claim-form.tsx`, retirar el campo subcategoría y añadir el selector Leaflet/OpenStreetMap para el lugar de los hechos, con selección por toque/clic y opción de geolocalización del navegador.
- La ubicación y la zona/sector son opcionales; conservar el texto descriptivo del lugar como obligatorio.
- La columna `subcategoria` permanece en la base de datos para no alterar registros ni RPC históricas; dejar de capturarla y ocultarla en detalle y exportación.

## 5. Cambios de backend y base de datos

### A. Derivación

- Revisar la función actual `rpc_sugerir_area` y las tablas `categorias`/`reglas_derivacion` en la base remota antes de cambiarla.
- Asegurar que la recomendación use únicamente reglas activas y vigentes, con desempate determinista por prioridad. Si hay empate o no existe regla, devolver una respuesta explícita sin sugerencia.
- La RPC de sugerencia es informativa: no cambia el reclamo. La asignación se persiste mediante la RPC de acción existente, con validación de rol, transición y área.
- Si se incorpora el indicador «derivación correcta al primer intento», añadir un registro de auditoría para la sugerencia mostrada, área seleccionada y resultado final. No inferir ese indicador solo del área actual, porque el expediente puede ser reasignado después.

### B. Zonas para el mapa

- Crear, mediante una migración incremental, un catálogo `zonas_reclamo` con identificador estable, nombre, código, vigencia y orden de presentación.
- Añadir a `reclamos` una FK nullable `zona_id`, para conservar compatibilidad con los expedientes existentes.
- Aplicar RLS: la escritura de `zona_id` debe ocurrir en la RPC de registro validando que la zona esté activa; los indicadores por zona solo deben estar disponibles para supervisor/administrador.
- Añadir latitud/longitud nullable para reclamos nuevos, con validación de rangos y redondeo en la RPC de registro. Para el tablero, redondear adicionalmente a celdas aproximadas de ~1 km y agrupar duplicados.
- La métrica del mapa usa el agregado de esas celdas; el conteo por zona municipal se conserva como complemento si hay un catálogo oficial.
- No ejecutar esta migración hasta validar con la Municipalidad los nombres y límites de los sectores y contrastar el esquema remoto.

### C. Métricas y reclamos todavía abiertos

- Extender los indicadores autorizados para incluir total recibido, respondido, pendiente, vencido, dentro de plazo y tiempo de atención por periodo, categoría, área y zona cuando haya suficientes datos.
- El promedio de respuesta debe identificar su universo: reclamos con respuesta comunicada. Mostrar además cuántos siguen pendientes y su antigüedad; no excluirlos silenciosamente.
- Para comparar el pretest y postest, exportar datos por reclamo con identificador anonimizado, fecha de registro, fecha de respuesta si existe, estado, zona, correcciones y área de destino. Mantener separados los datos de contacto.
- No cambiar la definición de días hábiles, pausas ni vencimientos del sistema sin una decisión institucional documentada.

### D. Registro de calidad de derivación

- Si la tesis y el asesor aprueban ese indicador, registrar eventos inmutables: categoría usada para sugerir, área sugerida, área elegida, confirmación/corrección, fecha y actor.
- No guardar texto ciudadano en el evento de telemetría. El evento debe referenciar el reclamo mediante su ID interno y quedar sometido a permisos de auditoría.
- Reportar «asignaciones corregidas» y «reasignaciones posteriores» como medidas distintas.

## 6. Alineación con las mediciones de la tesis

| Objetivo/dimensión de la tesis | Evidencia en el sistema | Consideración |
|---|---|---|
| Tiempo de atención | Registro, respuesta comunicada, plazo y estado pendiente | Informar el denominador y los casos sin respuesta. |
| Registro correcto | Campos completos y correcciones realizadas | Acordar criterios de corrección con el instrumento de observación. |
| Satisfacción | Encuesta antes/después, sin alterar sus ítems sin aprobación | No asumir satisfacción a partir de clics o uso del sistema. |
| Funcionalidad inteligente | Recomendación de derivación, alertas y requerimientos aceptados | Documentar requisitos y pruebas de aceptación en el SRS/backlog. |
| Usabilidad | SUS y tiempo de aprendizaje del personal | Mantener mediciones previstas en la tesis. |
| Mapa por zona | Conteos agregados por zona | Es apoyo a la decisión; no sustituye una dimensión planteada en la tesis. |

La tesis ya tiene tres resultados principales. Añadir «precisión de derivación» como resultado inferencial requiere actualizar operacionalización, instrumentos, hipótesis si corresponde y aprobación del asesor. Mientras tanto, puede quedar como dato descriptivo de funcionamiento de la plataforma.

## 7. Punto metodológico que debe resolverse antes de medir

La tesis contempla excluir registros sin fecha de resolución. Eso puede sesgar a la baja el tiempo promedio si los expedientes más demorados permanecen abiertos al terminar el periodo. Antes de recolectar datos, acordar con el asesor una regla que conserve esos casos: por ejemplo, informar por separado el número de pendientes y su tiempo transcurrido al cierre del periodo. No presentar solo el promedio de expedientes ya respondidos como si representara todos los reclamos recibidos.

## 8. Secuencia de implementación

1. **Confirmar esquema remoto y decisiones municipales:** reglas de derivación, sectores oficiales, permisos, estados y datos de prueba.
2. **Integrar la recomendación existente:** frontend de derivación y mensaje para ausencia de regla; sin modificar datos del reclamo hasta confirmar.
3. **Simplificar detalle y respuesta:** flujo contextual por rol, aprobación obligatoria y eliminación de confirmaciones rutinarias.
4. **Mejorar priorización de bandeja:** usar plazos ya calculados por backend.
5. **Agregar ubicación y mapa:** migraciones incrementales, RPC segura, formulario Leaflet/OpenStreetMap con pin opcional y tablero con celdas agregadas; mantener vacíos los datos históricos sin ubicación y cumplir la política de mosaicos OSM.
6. **Incorporar medición de derivación**, solo si el asesor acepta ampliar la operacionalización.
7. **Validar seguridad y despliegue:** RLS/RPC por rol y área, migraciones aplicadas en el orden correcto, frontend en Vercel y funciones Edge desplegadas en Supabase cuando sean modificadas.

## 9. Criterios de aceptación

- El área sugerida coincide con una regla activa y vigente, o se explica que no hay sugerencia.
- Ninguna derivación se confirma sin pasar por la autorización de backend.
- El responsable puede preparar y enviar el borrador desde su espacio de trabajo; la respuesta no se comunica hasta la aprobación del supervisor.
- Una respuesta devuelta vuelve al responsable con la observación del supervisor.
- La bandeja distingue vencidos y próximos a vencer usando los cálculos backend.
- El tablero no expone datos personales ni ubicaciones exactas y presenta el total sin zona.
- Las métricas muestran pendientes y denominadores, no solo promedios de casos resueltos.
- Las funciones nuevas respetan RLS, perfiles activos, permisos por área y auditoría existentes.
- La medición pretest/postest conserva definiciones consistentes y no añade indicadores inferenciales sin actualizar la tesis.

## 10. Límites de la primera versión

- No usar un modelo generativo para decidir automáticamente el área ni redactar/emitir respuestas.
- No eliminar la aprobación obligatoria del supervisor.
- No cambiar DNI+código de consulta, autenticación, RLS ni protecciones de anexos como parte del rediseño de experiencia.
- No publicar datos ficticios en los indicadores del estudio.
- No desplegar migraciones o funciones directamente en producción sin validar primero su efecto en el proyecto Supabase correcto.
