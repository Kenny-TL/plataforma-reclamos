# Plataforma digital de gestión de reclamos ciudadanos

Sistema para el registro, seguimiento y atención de reclamos de la Municipalidad Distrital de Pillco Marca. Es el producto tecnológico de la tesis **“Efecto de una plataforma digital inteligente en la atención de reclamos ciudadanos de la Municipalidad Distrital de Pillco Marca, 2026”**.

## Estado del repositorio

El código fuente incluye el portal ciudadano, el panel municipal, la derivación asistida por reglas, la priorización por plazos y el mapa territorial con Leaflet/OpenStreetMap. El repositorio contiene migraciones y funciones Edge que deben corresponder a la versión publicada. La documentación disponible no confirma de forma consistente el estado remoto de todas ellas; consulta `docs/operacion/DEPLOYMENT.md` antes de presentar o modificar el despliegue.

## Inicio local

1. Instala Node.js y las dependencias con `npm ci`.
2. Usa `.env.example` como referencia y configura `.env.local` con la URL y la clave pública de Supabase. No copies claves de servicio al frontend ni al repositorio; `.env.local` está excluido de Git.
3. Ejecuta `npm run dev` y abre `http://localhost:3000`.

Comprobaciones disponibles: `npm run lint`, `npm run test`, `npx --no-install tsc --noEmit --incremental false` y `npm run build`. Revisa la documentación de validación antes de interpretar sus resultados.

## Documentación

El índice principal está en [`docs/README.md`](docs/README.md). Ahí se organiza la documentación técnica, operación, validación, relación con la tesis y el estado de los entregables académicos. Los informes anteriores se conservan en `docs/historico/` y no describen necesariamente la versión actual.

## Estructura principal

- `src/`: aplicación Next.js y componentes.
- `supabase/functions/`: funciones Edge.
- `supabase/migrations/`: cambios incrementales de base de datos.
- `supabase/seed/`: datos ficticios opcionales para el mapa; no los uses en la base de datos del estudio.
- `tests/`: pruebas automatizadas disponibles.
- `docs/`: documentación técnica y preparación de entregables.

Los mosaicos de OpenStreetMap no requieren una clave de API. El mapa conserva la atribución y debe respetar la política de uso del servicio.
