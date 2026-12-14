# SPEC 10 — Login/Registro con transición de ola líquida

> **Estado:** Draft
> **Fecha:** 2026-12-13
> **Objetivo:** Rediseñar la pantalla de acceso en una tarjeta de dos mitades con ilustración de farmacia en la mitad blanca y formulario de Iniciar Sesión en la mitad verde azulada, con una transición de ola de 0.8s que invierte los lados al pulsar "Crear Cuenta" o "Iniciar Sesión".

## Por qué existe este spec

El login actual (`src/routes/login/+page.svelte`) es una tarjeta simple y plana. El usuario pidió una interfaz de acceso con identidad visual de farmacia, mitades diferenciadas (blanca con ilustración, verde azulada con el formulario) y un intercambio animado entre Iniciar Sesión y Crear Cuenta, sin recargar la página. Este spec define ese rediseño y el backend del registro.

## Alcance

**Incluye:**

- Reescritura de `src/routes/login/+page.svelte` manteniendo el action `login` existente intacto.
- Nuevo action `registro` en `src/routes/login/+page.server.ts`.
- Componentes nuevos en `src/lib/components/auth/`:
  - `TarjetaAcceso.svelte`: tarjeta central redondeada, dos mitades, separador en forma de ola (SVG), estado `modo: 'login' | 'registro'`, botones de cambio.
  - `OndaFarmacia.svelte`: ilustración SVG plana (farmacéutico con bata blanca, estantes con medicinas/pastillas, cruz verde de farmacia).
  - `FormularioLogin.svelte`: campos correo y contraseña, botón "Ingresar", enlace "Crear Cuenta".
  - `FormularioRegistro.svelte`: campos nombre, correo, contraseña y confirmar contraseña, botón "Registrarse", enlace "Iniciar Sesión".
- Logo: se reutiliza el componente `Logo.svelte` existente (decisión tomada en la fase de preguntas).
- Animación de transición de 0.8s, elástica (cubic-bezier con overshoot), sin recarga de página, respetando `prefers-reduced-motion` (ya forzado globalmente en `src/app.css`).
- Registro real: insert en `usuarios` con bcrypt, verificación de email duplicado, creación de sesión y redirección a `/` (igual que el login).

**Fuera de alcance (for future specs / no incluido):**

- Rutas nuevas (`/registro` u otro); el toggle vive en la misma ruta `/login`.
- Backend de registro separado en otra ruta o módulo de servidor nuevo; el action `registro` vive en el mismo `+page.server.ts`.
- Assets externos (imágenes raster o SVG en `static/`); la ilustración es SVG inline.
- Cambios de esquema (`src/schema.ts` no se toca).
- Autenticación social, recuperación de contraseña, verificación de email, roles distintos al default.
- Animación de otras transiciones (paneles laterales, modales).

## Modelo de datos

No se crean tablas ni columnas. El action `registro` recibe `nombre`, `email`, `password` y `confirmacion` (todos strings) vía `request.formData()`.

Reglas de validación del action `registro`:

- `nombre`: obligatorio, `trim`, longitud 2-150.
- `email`: obligatorio, `trim`, minúsculas, formato email simple (contiene `@` y un punto después).
- `password`: obligatoria, mínimo 8 caracteres.
- `confirmacion`: obligatoria, debe ser igual a `password`.
- `email` único: si ya existe un usuario con ese email (comparación `lower(email)`), el action devuelve `fail` con error "El correo ya está registrado.".
- Usuario nuevo: `id = randomUUID()`, `rol` default (`CAJERO`), `activo` true, `password = await bcrypt.hash(password, 10)`.
- Tras crear el usuario: `crearSesion(usuario.id)`, cookie de sesión igual que en el login, `redirect(303, '/')`.
- No se aplica el bloqueo por intentos fallidos al registro.

## Archivos afectados

- `src/routes/login/+page.svelte`: reescrita; renderiza `TarjetaAcceso` con el `form` de la página.
- `src/routes/login/+page.server.ts`: se añade la action `registro` (el action `login` no cambia).
- `src/lib/components/auth/TarjetaAcceso.svelte`: nueva; tarjeta, mitades, separador de ola, estado `modo`, botones "Crear Cuenta" / "Iniciar Sesión".
- `src/lib/components/auth/OndaFarmacia.svelte`: nueva; SVG inline de la ilustración.
- `src/lib/components/auth/FormularioLogin.svelte`: nueva; reutiliza los campos existentes del login (email, password) y el enlace "Crear Cuenta".
- `src/lib/components/auth/FormularioRegistro.svelte`: nueva; campos nombre, email, password, confirmar; botón "Registrarse"; enlace "Iniciar Sesión".
- `src/app.css`: posiblemente, para clases de animación de la tarjeta (o se deja en el `<style>` del componente; se prefiere lo anterior si ya existe el patrón).

## Plan de implementación

1. Crear `FormularioLogin.svelte` copiando los campos del login actual (email, password) con `use:enhance`, `action="?/login"`, manejo de `form?.error`, y enlace "Crear Cuenta" que llama al callback `onCambiarACuenta`.
2. Crear `FormularioRegistro.svelte` con campos nombre, email, password, confirmar; `use:enhance`, `action="?/registro"`; enlace "Iniciar Sesión" que llama al callback `onCambiarAInicioSesion`.
3. Crear `OndaFarmacia.svelte` con SVG inline: farmacéutico con bata blanca, estantes con pastillas/medicinas, cruz verde, todo en estilo plano (sin degradados complejos).
4. Crear `TarjetaAcceso.svelte`:
   - Props: `form` (datos de acción), `onCambiarACuenta`, `onCambiarAInicioSesion`.
   - Estado interno `modo: 'login' | 'registro'`.
   - Estructura: `.tarjeta` (redondeada, overflow oculto) con `.mitad.mitad-izquierda` (blanca) y `.mitad.mitad-derecha` (verde azulado), separadas por un SVG de ola en el centro.
   - Modo `login`: izquierda muestra `OndaFarmacia`, derecha muestra `FormularioLogin`.
   - Modo `registro`: izquierda muestra `FormularioRegistro`, derecha muestra `OndaFarmacia`.
   - Al cambiar de modo, el contenido nuevo entra deslizándose desde la derecha (`transform: translateX(100%)` → `translateX(0)`) con transición de 0.8s y cubic-bezier elástico; el contenido anterior se retira. Sin recarga de página.
   - Botones de cambio: "Crear Cuenta" dentro del login, "Iniciar Sesión" dentro del registro.
5. Añadir la action `registro` en `src/routes/login/+page.server.ts` siguiendo las reglas de la sección "Modelo de datos".
6. Verificar con `npm run check` y `npm run build`; probar en navegador (Playwright): carga `/login`, se ve el login; se hace clic en "Crear Cuenta", el formulario de Registro aparece con animación de ~0.8s; se hace clic en "Iniciar Sesión", se vuelve al login.

## Criterios de aceptación

- [ ] `/login` muestra una tarjeta central redondeada con dos mitades: izquierda blanca con ilustración SVG de farmacia, derecha verde azulada con el formulario de Iniciar Sesión.
- [ ] El logo mostrado es el de `Logo.svelte` existente.
- [ ] El formulario de Iniciar Sesión conserva los campos email y contraseña y el action `?/login`.
- [ ] El enlace "Crear Cuenta" cambia a la vista de Registro sin recargar la página.
- [ ] El formulario de Registro tiene nombre, email, contraseña y confirmar contraseña, y envía a `?/registro`.
- [ ] La transición dura ~0.8s, es elástica (cubic-bezier con overshoot), y se detiene con `prefers-reduced-motion`.
- [ ] Al pulsar "Iniciar Sesión" se regresa al login con la misma animación.
- [ ] El action `registro` valida campos, rechaza email duplicado, inserta el usuario con bcrypt, crea sesión y redirige a `/`.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** backend real para registro (action `registro` en el mismo `+page.server.ts`, bcryptjs, insert en `usuarios`, sesión y redirect).
- **Sí:** ilustración como SVG inline en `OndaFarmacia.svelte` (sin archivos en `static/`).
- **Sí:** reutilizar `Logo.svelte` (decisión de la fase de preguntas); el texto "Farmacia San José" no se usa en esta spec.
- **Sí:** toggle en la misma ruta `/login`, sin recarga (estado `modo` en `TarjetaAcceso.svelte`).
- **Sí:** campos del registro: nombre, email, password, confirmar contraseña; password mínimo 8.
- **Sí:** rol del nuevo usuario por defecto (`CAJERO`, el default del schema).
- **No:** ruta `/registro` separada.
- **No:** assets externos/raster.
- **No:** cambios de esquema.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La BD no está disponible en el entorno de prueba | El registro requiere BD; se prueba la UI y el action `login` existente; el action `registro` se verifica con `npm run check` y, si hay BD, con una prueba manual. |
| El slide-in del contenido nuevo se ve distinto a lo descrito | Se verifica con Playwright: al cambiar de modo, el formulario de Registro aparece en la mitad izquierda deslizándose desde la derecha durante ~0.8s. |
| Doble envío de formulario al usar `use:enhance` en ambos formularios | Cada formulario tiene su propio `action="?/login"` o `action="?/registro"`; el toggle no envía formularios. |

## Lo que **no** está en este spec

- Rutas `/registro` u otro.
- Assets externos (SVG/PNG en `static/`).
- Cambios de esquema.
- Autenticación social, recuperación de contraseña, verificación de email.
- Animaciones de otras pantallas.
