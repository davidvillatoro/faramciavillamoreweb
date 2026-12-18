# SPEC 15 — Privacidad de ventas por rol

> **Estado:** Aprobado
    > **Depende de:** SPEC 06, SPEC 08
> **Fecha:** 2026-12-16
> **Objetivo:** Quitar al usuario no admin toda la información de ventas globales y dejarle ver únicamente sus propias ventas.

## Por qué existe este spec

El inicio muestra "Ventas del mes" y "Actividad reciente" con las ventas de todos los usuarios, sin importar el rol. El cajero y el farmacéutico no deben ver el total vendido ni las ventas de sus compañeros. `/ventas` ya filtra por usuario, pero el dashboard no.

## Alcance

**Incluye:**

- `obtenerDashboard` recibe el rol y devuelve solo `productosTotales` y `alertasStock` para no-admin; sin `ventasMes` y sin `actividadReciente`.
- Inicio: ocultar la tarjeta "Ventas del mes" y el panel "Actividad reciente" para no-admin; los accesos directos ocupan el ancho.
- `/ventas` sigue disponible para todos, pero el servidor fuerza `usuarioId = usuario.id` para no-admin (ya existe; se conserva y se prueba).
- `Resultados` y `Total vendido` de `/ventas` quedan calculados sobre las ventas propias.
- `/ventas/[id]` y `/ventas/[id]/recibo` siguen permitiendo solo al dueño o a ADMIN (ya existe; se conserva y se prueba).
- Reportes sigue siendo solo ADMIN.

**Fuera de alcance (for future specs / no incluido):**

- Quitar `/ventas` al cajero.
- Cambiar permisos de POS, inventario o clientes.
- Auditoría de accesos.
- Reportes para no-admin.

## Modelo de datos

No crea estructuras. Reutiliza `ventas`, `usuarios`, `productos` e `inventarios`.

## Archivos afectados

- `src/lib/server/dashboard.ts`: parámetros de rol.
- `src/routes/(app)/+page.server.ts` y `+page.svelte`.
- `src/routes/(app)/ventas/+page.server.ts` (revisión y prueba).
- `src/lib/server/permisos.ts` (sin cambios de matriz).

## Plan de implementación

1. Cambiar `obtenerDashboard` para recibir el usuario y devolver solo inventario cuando el rol no es ADMIN.
2. Pasar `locals.usuario` desde el `load` del inicio.
3. Ajustar el inicio: tarjetas y paneles condicionados por rol.
4. Revisar `/ventas` y confirmar que `sumaTotal` usa el mismo filtro que el listado.
5. Probar con los tres roles y correr `npm run check` y `npm run build`.

## Criterios de aceptación

- [ ] CAJERO y FARMACEUTICO no ven "Ventas del mes" en el inicio.
- [ ] CAJERO y FARMACEUTICO no ven "Actividad reciente" en el inicio.
- [ ] CAJERO ve en `/ventas` solo sus ventas.
- [ ] El "Total vendido" del cajero corresponde solo a sus ventas.
- [ ] Un CAJERO que abre `/ventas/[id]` de otro usuario recibe 403.
- [ ] ADMIN sigue viendo todas las ventas y las métricas del inicio.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** mantener `/ventas` para no-admin con filtro propio. El cajero necesita reimprimir lo que vendió.
- **Sí:** quitar solo métricas globales del inicio.
- **Sí:** forzar el filtro en el servidor, no en la UI.
- **No:** quitar el módulo de ventas al cajero.
- **No:** ocultar el total propio.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Manipular `usuarioId` en la URL | El servidor ignora el parámetro para no-admin y fuerza el propio. |
| Un endpoint nuevo devuelva conteos globales | Revisión de los `load` de ventas y dashboard. |

## Lo que **no** está en este spec

- Cambios de permisos en otras áreas.
- Reportes para no-admin.
- Registro de auditoría.
