# SPEC 11 — Sesión, historial y navegación

> **Estado:** Aprobado
> **Fecha:** 2026-12-16
> **Objetivo:** Impedir que el botón atrás regrese al login con sesión activa y que adelante muestre pantallas privadas sin sesión.

## Por qué existe este spec

Hoy `src/routes/login/+page.server.ts` no tiene `load`, así que un usuario autenticado puede volver al formulario de login con el botón atrás. Las pantallas privadas tampoco envían cabeceras de caché, por lo que "adelante" puede mostrar contenido viejo después del logout. Este spec cierra esos dos huecos.

## Alcance

**Incluye:**

- `load` en `src/routes/login/+page.server.ts`: si `locals.usuario` existe, `redirect(303, '/')`.
- `Cache-Control: no-store` en `/login` y en todas las rutas privadas, aplicado en `src/hooks.server.ts`.
- Recarga al volver por caché del navegador (bfcache) con `pageshow` + `event.persisted` en `src/routes/+layout.svelte`.
- Mantener `/login` en `RUTAS_PUBLICAS` para evitar bucles de redirección.
- Logout sigue redirigiendo a `/login`; el botón atrás no restaura la sesión porque la cookie ya se borró.
- Verificación con Playwright: login, atrás, logout, adelante.

**Fuera de alcance (for future specs / no incluido):**

- Rediseño del login (SPEC 10).
- Expiración de sesión, "recordarme", 2FA, recuperación de contraseña.
- Bloquear o manipular el botón atrás del navegador.

## Modelo de datos

No introduce estructuras nuevas. Reutiliza la cookie `NOMBRE_COOKIE_SESION` (`httpOnly`, `sameSite: 'lax'`) y la tabla `sesiones` de SPEC 08.

## Archivos afectados

- `src/routes/login/+page.server.ts`: nuevo `load`.
- `src/hooks.server.ts`: cabeceras `no-store` después de `resolve`.
- `src/routes/+layout.svelte`: listener `pageshow`.
- `src/routes/(app)/+layout.server.ts`: se mantiene igual.

## Plan de implementación

1. Agregar `load` en `/login` que redirija a `/` cuando haya sesión. Verificación: con sesión, abrir `/login` lleva a `/`.
2. Aplicar `no-store` a `/login` y a las rutas privadas en `hooks.server.ts`. Verificación: la respuesta incluye `Cache-Control: no-store`.
3. Agregar el listener `pageshow` en el layout raíz. Verificación: volver con "adelante" después del logout revalida contra el servidor.
4. Probar el ciclo completo con Playwright y correr `npm run check` y `npm run build`.

## Criterios de aceptación

- [ ] Con sesión activa, abrir `/login` redirige a `/`.
- [ ] Después del login, "atrás" no muestra el formulario de login.
- [ ] Después del logout, "adelante" no muestra contenido privado.
- [ ] Las respuestas de rutas privadas y de `/login` llevan `Cache-Control: no-store`.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** redirección en servidor desde `/login`. Funciona con URL directa, marcadores y bfcache.
- **Sí:** `no-store` + recarga por `pageshow` para cubrir navegadores que restauran la página sin red.
- **No:** `history.replaceState` en el cliente al iniciar sesión. No controla la entrada del POST.
- **No:** deshabilitar el botón atrás.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Bucle de redirección si `/login` deja de ser público | Se mantiene en `RUTAS_PUBLICAS`; prueba manual del ciclo. |
| Chrome restaura desde bfcache sin red | Listener `pageshow` recarga y el servidor revalida la sesión. |

## Lo que **no** está en este spec

- Cambios visuales al login.
- Políticas de contraseña o sesión.
- Bloqueo del historial del navegador.
