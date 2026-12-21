# SPEC 01 — Fundaciones: base técnica, autenticación y shell de la aplicación

> **Estado:** Aprobado
> **Depende de:** —
> **Fecha:** 2026-12-11
> **Objetivo:** Dejar la aplicación web VillaMore con acceso autenticado, shell visual moderno (tema claro/oscuro animado) y dashboard conectado a la base PostgreSQL existente.

## Alcance

**Incluye:**

- Instalación y configuración de dependencias base: `pg`, `drizzle-kit`, `bcryptjs`, Tailwind CSS v4, `bits-ui`/`shadcn-svelte`, `lucide-svelte` y `tw-animate-css`.
- Acceso a datos en servidor con Drizzle y `pg`, leyendo `DATABASE_URL` desde `$env/dynamic/private`.
- Autenticación con `bcryptjs` contra la tabla `usuarios` existente.
- Sesión persistida en la nueva tabla `sesiones`, token en cookie `httpOnly`.
- `hooks.server.ts` que protege rutas y expone `locals.usuario`.
- Pantalla de login moderna con estados de carga y error.
- Cierre de sesión que elimina cookie y registro de sesión.
- Shell de la aplicación: sidebar, topbar, tarjeta de usuario, navegación por rol y botón de logout.
- Tema oscuro por defecto, toggle a claro persistido y sin parpadeo al cargar.
- Dashboard con métricas reales (productos totales, ventas del mes, alertas de stock), actividad reciente y accesos directos.
- Marca VillaMore y logo en login y sidebar.
- Rutas de futuras secciones visibles pero deshabilitadas con etiqueta "Próximamente".

**Fuera de alcance (para specs posteriores):**

- CRUD de catálogos, productos, presentaciones, clientes, lotes e inventario.
- Punto de venta, historial de ventas, recibos y anulación.
- Reportes y exportación a Excel.
- Gestión de usuarios y permisos (más allá de leer el rol para navegar).
- Configuración FEL e integración con PAC.
- Edición del perfil del usuario.

## Modelo de datos

Se agrega una sola tabla a `src/schema.ts`. El resto del modelo ya existe.

```ts
export const sesiones = pgTable("sesiones", {
  id: text("id").primaryKey(),
  tokenHash: text("tokenHash").notNull(),
  usuarioId: text("usuarioId")
    .notNull()
    .references(() => usuarios.id, { onUpdate: "cascade", onDelete: "cascade" }),
  expiraEn: timestamp("expiraEn").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});
```

Convenciones:

- La cookie `villamore_sesion` guarda el token en claro; en la tabla solo se guarda su hash SHA-256.
- La sesión dura 8 horas desde su creación.
- La cookie es `httpOnly`, `sameSite: 'lax'`, `secure` en producción y `path: '/'`.
- El tema se guarda en `localStorage` con la clave `villamore-tema` y valores `'light'` / `'dark'`.
- `locals.usuario` expone `{ id, nombre, email, rol }` o `null`.
- El logo se sirve desde `static/logo/villamore.svg` → `/logo/villamore.svg` (SVG generado en código; `villamore.jpeg` queda como respaldo).
- Paleta derivada del logo (`#1B2A4A` navy, `#FF6B6B` coral, `#14B8A6` teal) en variables CSS.

## Archivos afectados

- `package.json`, `vite.config.ts`, `.env`, `drizzle.config.ts`.
- `src/app.css`, `src/app.html`, `src/app.d.ts`, `src/hooks.server.ts`.
- `src/schema.ts`.
- `src/routes/+layout.svelte`.
- `src/routes/login/+page.svelte`, `src/routes/login/+page.server.ts`.
- `src/routes/(app)/+layout.svelte`, `src/routes/(app)/+layout.server.ts`.
- `src/routes/(app)/+page.svelte`, `src/routes/(app)/+page.server.ts`.
- `src/lib/server/db.ts`, `src/lib/server/auth.ts`, `src/lib/server/dashboard.ts`.
- `src/lib/config/navegacion.ts`.
- `src/lib/components/AppSidebar.svelte`, `AppTopbar.svelte`, `ThemeToggle.svelte`, `StatCard.svelte`, `NavItem.svelte`, `Logo.svelte`.
- `static/logo/villamore.svg` (respaldo: `static/logo/villamore.jpeg`).

## Plan de implementación

1. Instalar dependencias y configurar Tailwind v4 en `vite.config.ts`; reemplazar `src/app.css` por la base de estilos. Verificación: `npm run dev` muestra una página con clases Tailwind aplicadas.
2. Crear `src/lib/server/db.ts` con pool de `pg` y Drizzle, leyendo `$env/dynamic/private`. Ajustar `drizzle.config.ts` para cargar `.env`. Verificación: una `load` de servidor devuelve el conteo de `productos`.
3. Agregar `sesiones` a `src/schema.ts` y aplicar el cambio con `drizzle-kit push`. Verificación: la tabla existe en PostgreSQL y `npm run check` pasa.
4. Implementar `src/lib/server/auth.ts` (hash de token, crear/validar/cerrar sesión) y `src/app.d.ts` con `App.Locals`. Verificación: crear y validar una sesión desde una `load`.
5. Crear `src/hooks.server.ts` que lee la cookie, valida la sesión y redirige a `/login` si no hay usuario. Verificación: `GET /` sin cookie redirige a `/login`.
6. Implementar `src/routes/login/+page.svelte` y `+page.server.ts` con acción de login, mensajes de error y bloqueo de 5 intentos por 15 minutos en memoria. Verificación: credenciales válidas crean sesión; incorrectas muestran error.
7. Implementar la acción de logout en `(app)` que borra cookie y registro de sesión. Verificación: tras logout, `/` vuelve a redirigir a `/login`.
8. Copiar el logo desde la carpeta `logo` a `static/logo/villamore.svg` y construir el shell `(app)/+layout.svelte` con sidebar, topbar, tarjeta de usuario y navegación filtrada por rol. Verificación: login entra al dashboard con el logo visible.
9. Implementar tema oscuro por defecto, toggle persistido y script previo al render en `app.html` / `+layout.svelte`. Verificación: recargar mantiene el tema elegido sin parpadeo.
10. Implementar el dashboard (`(app)/+page.svelte` y `+page.server.ts`) con métricas, actividad reciente, accesos directos y transiciones. Verificación: los números coinciden con la base real.
11. Marcar las secciones futuras como deshabilitadas con "Próximamente" y mostrar acceso restringido para roles sin permiso. Verificación: un `CAJERO` no ve usuarios ni configuración.

## Criterios de aceptación

- [ ] `npm run dev` levanta la app sin errores en consola.
- [ ] `npm run check` termina sin errores.
- [ ] `npm run build` termina correctamente.
- [ ] Sin sesión, `/` redirige a `/login`.
- [ ] Con credenciales válidas de la base existente se crea la cookie `villamore_sesion` y se entra al dashboard.
- [ ] Con credenciales inválidas se muestra un error y no se crea sesión.
- [ ] Tras 5 intentos fallidos con el mismo email, el login se bloquea 15 minutos con mensaje.
- [ ] Logout borra la cookie, borra el registro en `sesiones` y redirige a `/login`.
- [ ] El tema inicia en oscuro, el toggle lo cambia, y la preferencia sobrevive a recargar.
- [ ] El logo VillaMore se ve en login y en el sidebar.
- [ ] El sidebar muestra solo las secciones permitidas para el rol.
- [ ] El dashboard muestra productos totales, ventas del mes, alertas de stock y actividad reciente con datos reales.
- [ ] Las secciones futuras aparecen deshabilitadas con "Próximamente" y no producen 404.
- [ ] Las animaciones respetan `prefers-reduced-motion`.

## Decisiones tomadas y descartadas

- **Sí:** Drizzle + `pg`, porque `src/schema.ts` ya es la fuente de verdad.
- **Sí:** sesión en tabla `sesiones` con token opaco; es revocable y no exige secretos nuevos en `.env`.
- **No:** cookie firmada con `SESSION_SECRET`, porque el repo prohíbe agregar secretos a `.env`.
- **Sí:** `bcryptjs`, por compatibilidad con los hashes existentes del proyecto viejo.
- **Sí:** Tailwind v4 + `bits-ui`/`shadcn-svelte` + `lucide-svelte`, por accesibilidad y velocidad de UI.
- **Sí:** tema oscuro por defecto, igual que el sistema original.
- **No:** librería de autenticación externa; el flujo es simple y propio.
- **Sí:** bloqueo de intentos en memoria, aceptable para una sola instancia Node.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `drizzle.config.ts` no carga `.env` automáticamente | Cargar la variable `DATABASE_URL` antes de definir credenciales. |
| Node 22.12 es menor que el `>=22.17` exigido | Se acepta el warning; dev/build funcionan. Actualizar Node queda como tarea aparte. |
| El logo está en una carpeta hermana con nombre similar y puede no existir en otra máquina | Copiarlo a `static/logo/` y versionarlo en el repo. |
| Sesiones expiradas se acumulan | Borrar sesiones vencidas en cada login exitoso. |
| El bloqueo de intentos se pierde al reiniciar | Aceptado para una sola instancia; una tabla de intentos sería otro spec. |

## Lo que **no** está en este spec

- Catálogos, productos, inventario, POS, ventas, reportes, usuarios y FEL.
- Recuperación de contraseña y edición de perfil.
- Gráficos de ventas.
- Multi-sucursal o despliegue en la nube.

Cada uno de esos puntos, si se implementa, va en su propio spec.
