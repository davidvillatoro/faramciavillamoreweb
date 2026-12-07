# AGENTS.md

Reglas para agentes e IA sobre este proyecto.

## Stack y estructura

- SvelteKit integrado (Svelte 5 con runas) + Vite 8 + TypeScript, con `@sveltejs/adapter-node`; todo corre en localhost.
- Configuración en `vite.config.ts` vía `sveltekit({ adapter })`. SvelteKit 3 **ya no usa** `svelte.config.js`.
- Rutas: `src/routes/+layout.svelte` (importa `src/app.css`) y `src/routes/+page.svelte`. Plantilla en `src/app.html`. Estáticos en `static/` (se sirven desde `/`).
- Alias `#lib` → `src/lib`, declarado en `package.json` (`imports`); usar `#lib/...` con extensión (p. ej. `#lib/Counter.svelte`), **no** `$lib`.
- Componentes reutilizables en `src/lib/`.
- Dominio en español.
- La lógica de negocio (ventas, descuentos de inventario, búsquedas) va en rutas de servidor (`+server.ts` / `+page.server.ts`), **no** en el navegador.
- SvelteKit 3 exige Node >= 22.17; el entorno actual tiene 22.12 (emite warning de engine, pero dev/build funcionan).

## Comandos

- `npm run dev` / `npm run build` / `npm run preview`.
- Verificación: `npm run check` (`svelte-kit sync` + svelte-check). No hay tests, lint ni formatter configurados.
- `npm run prepare` ejecuta `svelte-kit sync` y genera tipos en `.svelte-kit/` (ignorado por git).

## Drizzle / base de datos (gotchas)

- `src/schema.ts` es la fuente de verdad del dominio (IDs `text`, columnas camelCase, enums de PostgreSQL) y lo usará el backend; nunca importarlo desde componentes cliente.
- `drizzle.config.ts`: PostgreSQL, schema `./src/schema.ts`, salida `./drizzle/` (aún sin generar).
- `drizzle-kit` y el driver `pg` **no están instalados**: los comandos de drizzle-kit y `src/db.ts` fallan hasta instalarlos. No hay scripts de migración en `package.json`.
- `src/db.ts` usa `process.env.DATABASE_URL` y `node-postgres` (solo Node). Usarlo solo en rutas de servidor: en el navegador `process` no existe. Ojo: SvelteKit lee `.env` con `$env/dynamic/private`; `process.env` no se rellena solo desde `.env`.
- `.env` está versionado (no ignorado) y contiene `DATABASE_URL`; no agregar más secretos ahí.
## Specs

- Skills `spec` y `spec-impl` en `.agents/skills/`. `specs/` aún no existe; `/spec` crea `specs/NN-slug.md` en estado `Draft`.
- `/spec-impl` solo corre con estado "Approved/Aprobado" y usa la rama `spec-NN-slug`; por defecto **no** commitea (`AutoCommitSteps: false`). No commitear sin pedido explícito.

## MCPs

- Playwright (en `opencode.json`): guardar todas las capturas en `screenshots/`, nunca en la raíz ni en `public/` (se expondrían como estáticos). Nombre descriptivo, p. ej. `YYYY-MM-DD_descripcion.png`.
- Context7: usar para traer/verificar la documentación actualizada del framework y librerías.

## Spec Driven Development - Skills

- /spec Usaremos esta habilidad para crear las especificaciones.
- /spec-impl  Usaremos esta skill para realizar las implementaciones.

## reglas de codigo
- usuaras siempre el español para nombre variables etc, y usa codigo limpio.

## respuestas
- dame las respuestas , resultados etc. ya sea opencode o archivos que se crean en español.

