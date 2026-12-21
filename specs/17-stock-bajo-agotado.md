# SPEC 17 — Diferenciar stock bajo de stock agotado

> **Estado:** En revisión
> **Depende de:** SPEC 04, SPEC 07
> **Fecha:** 2026-12-20
> **Objetivo:** Mostrar "Stock agotado" (0 unidades) y "Stock bajo" (por encima de 0 y hasta el mínimo) como estados distintos en todas las pantallas, con regla y color únicos.

## Por qué existe este spec

Hoy un producto sin existencias dice "Stock bajo", igual que uno con pocas unidades. El rojo se usa para ambos, así que no se distingue lo urgente de lo crítico. Además cada pantalla calcula el estado con una regla distinta: unas usan `disponible < stockMinimo` y otras `disponible <= stockMinimo`, y el dashboard cuenta otra cosa (filas de `inventarios` por lote) que el resto de la app (presentaciones).

## Alcance

**Incluye:**

- Regla única en toda la app: `agotado = disponible <= 0` y `bajo = disponible > 0 && disponible <= stockMinimo`.
- `StockBadge.svelte`: etiqueta "Agotado" en rojo, "Stock bajo" en ámbar, "Disponible" en verde.
- Alertas: tipo nuevo `stockAgotado` con pestaña, sección y tarjeta de resumen propias.
- Dashboard: métricas `alertasStock` (bajos) y `alertasAgotados` derivadas de `listarAlertas()`, con dos StatCards.
- Reportes de inventario: `stockBajo()` deja de incluir ceros (se elimina el solape con `stockCero()`) y "Stock cero" pasa a llamarse "Stock agotado".
- Lista de inventario: dos StatCards y dos filtros ("Solo bajo mínimo" y "Solo agotados").
- Exportar CSV/Excel: la fila de ceros se etiqueta "Stock agotado".

**Fuera de alcance (para specs futuros):**

- Columna de "Estado" en la tabla "Existencias por presentación" del reporte.
- Notificaciones o avisos automáticos por productos agotados.
- Cambiar cómo se calcula el stock (sigue siendo `calcularStockPorPresentacion`).
- Umbral configurable de "stock crítico" distinto del stock mínimo.
- Cambios en el POS: ya distingue "Agotado" y bloquea la venta.

## Modelo de datos

No introduce datos nuevos. Cambian tipos y estructuras de salida existentes:

```ts
// src/lib/server/alertas.ts
export type TipoAlerta =
  | 'stockAgotado'
  | 'stockBajo'
  | 'proximoVencer'
  | 'vencido'
  | 'danoRetiro'

export type ResumenAlertas = {
  stockAgotados: Alerta[] // nivel 'critico'
  stockBajo: Alerta[]     // nivel 'advertencia'
  proximasAVencer: Alerta[]
  vencidos: Alerta[]
  danadosRetirados: Alerta[]
  total: number
}

// src/lib/server/dashboard.ts
type MetricasDashboardAdmin = {
  productosTotales: number
  ventasMes: number
  ventasHoy: number
  alertasStock: number      // presentaciones bajo el mínimo
  alertasAgotados: number   // presentaciones sin existencias
  productosPorVencer: number
}
```

Reglas:

- Agotado: `disponible <= 0`. Nivel `critico`. Detalle `Sin existencias / mínimo {stockMinimo}`.
- Bajo: `disponible > 0 && disponible <= stockMinimo`. Nivel `advertencia`.
- Servicios: se siguen excluyendo (`productos.esServicio = false` ya lo hace `calcularStockPorPresentacion`).
- Colores: agotado `peligro`, bajo `aviso`, sin problema `exito`.

## Archivos afectados

- `src/lib/components/StockBadge.svelte`
- `src/lib/components/AlertaCard.svelte`
- `src/lib/server/alertas.ts`
- `src/lib/server/dashboard.ts`
- `src/lib/server/reportes/inventario.ts`
- `src/routes/(app)/+page.svelte`
- `src/routes/(app)/inventario/+page.server.ts`
- `src/routes/(app)/inventario/+page.svelte`
- `src/routes/(app)/inventario/alertas/+page.server.ts`
- `src/routes/(app)/inventario/alertas/+page.svelte`
- `src/routes/(app)/reportes/inventario/+page.svelte`
- `src/routes/(app)/reportes/exportar/+server.ts`

## Plan de implementación

1. `StockBadge.svelte`: tres estados con etiqueta y color propios.
2. `alertas.ts`: nuevo tipo `stockAgotado`, partición de la lista de stock y `total` actualizado.
3. `alertas/+page.server.ts`: `TIPOS` suma `stockAgotado`.
4. `alertas/+page.svelte`: pestaña, sección, StatCard y grid de 5 tarjetas.
5. `AlertaCard.svelte`: metadatos por tipo (etiqueta, ícono, tono) en un solo registro.
6. `dashboard.ts`: se elimina `consultarAlertasStock()` y las métricas salen de `listarAlertas()`.
7. `(app)/+page.svelte`: StatCard de agotados, tono `aviso` para bajos y registro `etiquetasAlerta` completo.
8. `reportes/inventario.ts`: `stockBajo()` excluye ceros.
9. `reportes/inventario/+page.svelte` y `reportes/exportar/+server.ts`: renombrar "Stock cero" a "Stock agotado".
10. `inventario/+page.server.ts` y `+page.svelte`: estado `agotado`, segundo filtro y cuarta StatCard.
11. `npm run check` y `npm run build`.

## Criterios de aceptación

- [ ] En `/inventario`, una presentación con 0 unidades muestra la etiqueta "Agotado" en rojo y no "Stock bajo".
- [ ] En `/inventario`, una presentación con 0 < unidades ≤ mínimo muestra "Stock bajo" en ámbar.
- [ ] En `/inventario`, una presentación por encima del mínimo no muestra ninguna etiqueta de estado.
- [ ] El filtro "Solo bajo mínimo" muestra bajos y agotados; "Solo agotados" muestra solo los de 0.
- [ ] En `/inventario/alertas` existen las pestañas "Stock agotado" y "Stock bajo" con conteos distintos.
- [ ] Una presentación agotada aparece solo en la sección "Stock agotado" con nivel Crítico.
- [ ] En el dashboard, "Stock agotado" y "Stock bajo" son dos tarjetas con valores derivados de `listarAlertas()`.
- [ ] En `/reportes/inventario`, una presentación con 0 unidades aparece en "Stock agotado" y no en "Stock bajo".
- [ ] El CSV/Excel de inventario etiqueta las filas sin existencias como "Stock agotado".
- [ ] Ninguna pantalla usa la comparación `< stockMinimo` para el estado de stock.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** regla `<= stockMinimo` para "bajo". Coincide con el texto "Disponible ≤ stock mínimo" que ya mostraba el reporte y unifica las dos reglas que estaban mezcladas.
- **Sí:** pestaña y sección propias para agotados en alertas. Da conteo propio y permite actuar sobre lo crítico sin ruido.
- **Sí:** bajo en ámbar y agotado en rojo. El rojo queda reservado para lo más grave y coincide con el reporte, que ya usaba `aviso` para bajo.
- **Sí:** métricas del dashboard derivadas de `listarAlertas()`. La consulta anterior contaba filas de `inventarios` por lote con `inventarios.stockMinimo` (por defecto 0), que no es lo mismo que presentaciones bajo mínimo.
- **Sí:** presentaciones con `stockMinimo = 0` y 0 unidades se consideran agotadas. No se pueden vender, aunque no haya mínimo configurado.
- **Sí:** los contadores de inventario se calculan antes de aplicar el filtro de la tabla, para que las StatCards no cambien al filtrar.
- **Sí:** dos filtros checkboxes en `/inventario`. "Solo bajo mínimo" incluye agotados; "Solo agotados" los aísla.
- **No:** mantener "Stock cero" en reportes. Se renombra para que un solo nombre exista en la app.
- **No:** una sola StatCard en el dashboard con descripción combinada. Dos tarjetas separadas se leen de un vistazo.
- **No:** columna de estado en "Existencias por presentación". Se descarta para no agrandar este spec.
- **No:** tocar el POS. Ya muestra "Agotado" y bloquea la venta.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El número de la métrica del dashboard cambia respecto a la versión anterior | Es la corrección: antes contaba lotes, ahora presenta la misma medida que alertas y reportes. Se documenta en el commit. |
| Presentaciones con mínimo 0 y sin existencias ahora generan alerta | Es el comportamiento deseado: no se pueden vender. Si resulta ruidoso, se ajusta el mínimo del producto. |
| `total` de alertas crece al separar estados | El total suma ambas listas; la suma de antes ya incluía esos casos dentro de `stockBajo`. |

## Lo que **no** está en este spec

- Columna de estado en el reporte de existencias por presentación.
- Notificaciones de productos agotados.
- Umbral de stock crítico configurable.
- Cambios en el POS o en el cálculo de stock.
