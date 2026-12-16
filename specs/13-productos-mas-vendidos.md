# SPEC 13 — Reporte de productos más vendidos ampliado

> **Estado:** Borrador
> **Depende de:** SPEC 07
> **Fecha:** 2026-12-16
> **Objetivo:** Ampliar el reporte de productos más vendidos con Top N configurable, orden por ingreso y un gráfico de barras del top 10.

## Por qué existe este spec

El reporte ya existe en `/reportes` (top 8) y en `/reportes/productos` (tabla de 50). Falta control del tamaño del ranking, orden por ingreso y una lectura visual rápida. Este spec amplía lo que ya está, sin duplicarlo.

## Alcance

**Incluye:**

- En `/reportes/productos`: selector de Top 10 / 25 / 50 / 100.
- Orden por cantidad vendida o por ingreso generado.
- Gráfico de barras horizontal del top 10, hecho con CSS, sin librería nueva.
- `productosMasVendidos` acepta `orden: 'cantidad' | 'ingreso'`.
- La exportación CSV/Excel respeta `limite` y `orden`.
- El bloque de `/reportes` sigue mostrando el top 8 por cantidad.

**Fuera de alcance (for future specs / no incluido):**

- Ruta nueva `/reportes/mas-vendidos`.
- Comparación con período anterior.
- Bloque de más vendidos en el inicio.
- Librería de gráficos.

## Modelo de datos

No crea estructuras. Reutiliza `venta_items`, `ventas`, `presentaciones_producto`, `productos`.

## Archivos afectados

- `src/lib/server/reportes.ts`: parámetro de orden en `productosMasVendidos`.
- `src/lib/validacion/reportes.ts`: leer `limite` y `orden` con lista blanca.
- `src/routes/(app)/reportes/productos/+page.server.ts` y `+page.svelte`.
- `src/routes/(app)/reportes/exportar/+server.ts`.

## Plan de implementación

1. Agregar `orden` a `productosMasVendidos` y ordenar por `sum(cantidad)` o `sum(subtotal)`. Verificación: el orden por ingreso coincide con la columna Total.
2. Leer `limite` (10/25/50/100) y `orden` desde la URL con valores permitidos.
3. Agregar el selector y el orden al formulario de filtros.
4. Agregar el gráfico de barras del top 10 con `width` proporcional.
5. Pasar `limite` y `orden` a la exportación.
6. `npm run check` y `npm run build`.

## Criterios de aceptación

- [ ] Elegir Top 25 muestra como máximo 25 filas.
- [ ] Ordenar por ingreso ordena de mayor a menor por Total.
- [ ] El gráfico muestra 10 barras proporcionales al top 10.
- [ ] La exportación contiene las mismas filas y el mismo orden.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** barras CSS. No agrega dependencias.
- **Sí:** lista blanca de límites. Evita consultas gigantes.
- **No:** librería de gráficos.
- **No:** comparación con el período anterior (queda para otra spec).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un `limite` arbitrario en la URL genera consultas pesadas | Lista blanca 10/25/50/100. |
| El gráfico no coincide con la tabla | Ambos usan el mismo arreglo `masVendidos` ya ordenado. |

## Lo que **no** está en este spec

- Comparación entre períodos.
- Gráficos interactivos.
- Reporte en el dashboard.
