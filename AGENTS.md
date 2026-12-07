# AGENTS.md

Reglas para agentes e IA sobre este proyecto.

## Stack y estructura

- Svelte 5 (runas, p. ej. `$state`) + Vite 8 + TypeScript. **No es SvelteKit**: no hay router ni SSR, es una sola página. Entrada: `index.html` → `src/main.ts` → `src/App.svelte`.
- Componentes reutilizables en `src/lib/`.
- Dominio en español. `src/schema.ts` es la fuente de verdad de las tablas (IDs `text`, columnas camelCase, enums de PostgreSQL).

## Comandos

- `npm run dev` / `npm run build` / `npm run preview`.
- Verificación: `npm run check` (svelte-check + `tsc -p tsconfig.node.json`). No hay tests, lint ni formatter configurados.

## Drizzle / base de datos (gotchas)

- `drizzle.config.ts`: PostgreSQL, schema `./src/schema.ts`, salida `./drizzle/` (aún sin generar).
- `drizzle-kit` y el driver `pg` **no están instalados**: los comandos de drizzle-kit y `src/db.ts` fallan hasta instalarlos. No hay scripts de migración en `package.json`.
- `src/db.ts` usa `process.env.DATABASE_URL` y `node-postgres` (solo Node). No importarlo desde componentes Svelte: en el navegador `process` no existe y este front no tiene backend/servidor.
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

