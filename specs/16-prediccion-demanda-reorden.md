# SPEC 16 — Módulo de predicción de demanda y reorden

> **Estado:** implementado
> **Depende de:** SPEC 03, SPEC 04, SPEC 06, SPEC 14
> **Fecha:** 2026-12-20
> **Objetivo:** Consolidar el historial diario de ventas en el esquema `analytics` y calcular pronósticos de demanda a 7, 14 y 30 días con recomendaciones de reorden, expuestos en `/predicciones`.

## Por qué existe este spec

Las decisiones de compra se toman por intuición: no hay pronóstico ni punto de reorden calculado. Se necesita un módulo determinista (sin IA externa) que funcione en un equipo con poca RAM y CPU, y que no toque las tablas del dominio: todo lo nuevo vive aislado en el esquema `analytics` de la misma base de datos.

## Alcance

**Incluye:**

- Esquema `analytics.*` en la MISMA base de datos PostgreSQL: tablas `sales_history_daily`, `demand_forecasts`, `reorder_recommendations`, `etl_runs`, enum `estado_ejecucion` e índices. Todo creado con `IF NOT EXISTS` / `ON CONFLICT`.
- Solo lectura (`SELECT`) sobre `productos`, `presentaciones_producto`, `ventas`, `venta_items`, `lotes`, `inventarios` y `productos_solicitados`.
- Definición Drizzle con `pgSchema("analytics")` en `src/schema-analytics.ts`.
- ETL idempotente y por lotes pequeños (~100 presentaciones por lote): SQL set-based dentro de `analytics.*` invocado por un servicio fino en TypeScript; cada corrida queda bitacorada en `etl_runs`.
- Pronóstico WMA con pesos lineales decrecientes, ventana de 30 días, días sin venta contados como 0, horizontes 7/14/30 días.
- Stock de seguridad = 1.65 × desviación estándar diaria × √lead time, con lead time = 7 días (constante). Punto de Reorden (ROP) = demanda media diaria × 7 + stock de seguridad.
- Protección contra división por cero, valores nulos y productos sin rotación (pronóstico 0, σ 0, sin NaN).
- Stock actual = `SUM(inventarios.cantidad)` por presentación. Cantidad sugerida = `CEIL(ROP − stock)` cuando es positiva (mínimo 1, entero), 0 en caso contrario.
- Alertas de FEFO: `diasParaVencer` = días hasta el vencimiento del lote DISPONIBLE más próximo (a nivel presentación). Alerta de faltante: `faltante = true` cuando stock = 0 o existe solicitud PENDIENTE (SPEC 14).
- Productos con `activo = true` y `esServicio = false`, con al menos una presentación activa.
- Unidades vendidas por ítem = `COALESCE(venta_items.cantidadUnidades, venta_items.cantidad)`; solo ventas `estado = 'COMPLETADA'`.
- Servicios en `src/lib/server/analytics.ts`: `recalcularAnalytics()`, `obtenerPronosticos()`, `obtenerReorden()`, `estadoUltimaCorrida()`.
- Endpoints: `POST /api/analytics/recalcular` y `GET /api/analytics/predicciones` (solo ADMIN).
- Página `/predicciones` (solo ADMIN): tabla de recomendaciones con alertas de reorden/faltante/vencimiento, pronósticos 7/14/30, botón "Recalcular" y estado de la última corrida. Si la última corrida EXITO tiene más de 24 h, el `load` dispara el recálculo automáticamente.
- Entrada "Predicciones" en `src/lib/config/navegacion.ts`, visible solo para ADMIN (mismo control que `/reportes`).
- SQL manual `sql/16-prediccion-demanda.sql`.

**Fuera de alcance (for future specs / no incluido):**

- Segunda base de datos. IA externa. Modelos de ML o regresión.
- Cualquier `ALTER`, `UPDATE`, `DELETE`, `DROP` o `TRUNCATE` sobre tablas o esquemas fuera de `analytics.*`.
- Cron programado (node-cron u otros procesos de fondo).
- UI editable de parámetros: lead time, z y ventana son constantes en código.
- Notificaciones o avisos push por reorden.
- Órdenes de compra, proveedores, costos de reposición.
- Estacionalidad, pronóstico por categoría o por laboratorio.
- Cambios en reportes, POS, inventario o ventas existentes.

## Modelo de datos

```ts
// src/schema-analytics.ts
import { pgSchema, text, integer, doublePrecision, boolean, timestamp, date, primaryKey, index } from "drizzle-orm/pg-core";

export const analytics = pgSchema("analytics");
export const estadoEjecucion = analytics.enum("estado_ejecucion", ["EN_CURSO", "EXITO", "ERROR"]);

// Historial diario consolidado por presentación (1 fila por presentación × día)
export const salesHistoryDaily = analytics.table("sales_history_daily", {
  presentacionId: text("presentacionId").notNull(),
  fecha: date("fecha").notNull(),
  unidades: integer("unidades").notNull().default(0),
  transacciones: integer("transacciones").notNull().default(0),
  ingresos: doublePrecision("ingresos").notNull().default(0),
  actualizadoEn: timestamp("actualizadoEn").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.presentacionId, t.fecha] }),
  index("idx_sales_history_fecha").on(t.fecha),
]);

// Pronósticos por presentación y horizonte (PK compuesta = idempotencia)
export const demandForecasts = analytics.table("demand_forecasts", {
  presentacionId: text("presentacionId").notNull(),
  horizonteDias: integer("horizonteDias").notNull(),   // 7 | 14 | 30
  pronosticoDiario: doublePrecision("pronosticoDiario").notNull().default(0),
  pronosticoTotal: doublePrecision("pronosticoTotal").notNull().default(0),
  mediaDiaria: doublePrecision("mediaDiaria").notNull().default(0),
  desviacionEstandar: doublePrecision("desviacionEstandar").notNull().default(0),
  ventanaDias: integer("ventanaDias").notNull().default(30),
  metodo: text("metodo").notNull().default("WMA_LINEAL"),
  calculadoEn: timestamp("calculadoEn").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.presentacionId, t.horizonteDias] })]);

// Recomendaciones de reorden (1 fila por presentación)
export const reorderRecommendations = analytics.table("reorder_recommendations", {
  presentacionId: text("presentacionId").notNull().primaryKey(),
  demandaDiariaMedia: doublePrecision("demandaDiariaMedia").notNull().default(0),
  desviacionEstandar: doublePrecision("desviacionEstandar").notNull().default(0),
  stockSeguridad: doublePrecision("stockSeguridad").notNull().default(0),
  leadTimeDias: integer("leadTimeDias").notNull().default(7),
  puntoReorden: doublePrecision("puntoReorden").notNull().default(0),
  stockActual: integer("stockActual").notNull().default(0),
  cantidadSugerida: integer("cantidadSugerida").notNull().default(0),
  requiereReorden: boolean("requiereReorden").notNull().default(false),
  diasParaVencer: integer("diasParaVencer"),            // null = sin lote por vencer
  faltante: boolean("faltante").notNull().default(false),
  calculadoEn: timestamp("calculadoEn").notNull().defaultNow(),
}, (t) => [index("idx_reorden_requiere").on(t.requiereReorden)]);

// Bitácora de ejecuciones del ETL
export const etlRuns = analytics.table("etl_runs", {
  id: text("id").primaryKey(),
  tipo: text("tipo").notNull().default("COMPLETO"),
  estado: estadoEjecucion("estado").notNull().default("EN_CURSO"),
  inicioEn: timestamp("inicioEn").notNull().defaultNow(),
  finEn: timestamp("finEn"),
  filasProcesadas: integer("filasProcesadas").notNull().default(0),
  mensaje: text("mensaje"),
});
```

Reglas:

- Sin claves foráneas hacia tablas de `public.*`: el esquema `analytics` se puede dropear y recrear sin tocar el dominio. La integridad la valida el servicio.
- Las PK compuestas/únicas son lo que hace idempotentes los `INSERT ... ON CONFLICT DO UPDATE`.
- Parámetros del cálculo (constantes en `src/lib/server/analytics.ts`): `LEAD_TIME_DIAS = 7`, `VENTANA_DIAS = 30`, `Z_SEGURIDAD = 1.65`, `TAMANO_LOTE = 100`, `DIAS_VENCIMIENTO_ALERTA = 90`, `FREQUENCIA_RECALCULO_MS = 24 h`.
- Fórmulas: `WMA` con pesos lineales `i = 1..N` (día más reciente recibe peso N) sobre la ventana; los días sin fila en `sales_history_daily` entran como 0 mediante `generate_series`. `stockSeguridad = Z_SEGURIDAD × σ × LEAD_TIME_DIAS^0.5`. `puntoReorden = demandaDiariaMedia × LEAD_TIME_DIAS + stockSeguridad`. Si la ventana no tiene datos, σ = 0 y la fórmula degrada sin dividir entre cero.

## Archivos afectados

- `sql/16-prediccion-demanda.sql` (nuevo): `CREATE SCHEMA IF NOT EXISTS analytics`, enum, 4 tablas, índices y funciones SQL del ETL. Idempotente.
- `src/schema-analytics.ts` (nuevo): esquema Drizzle `analytics`.
- `src/lib/server/analytics.ts` (nuevo): constantes y servicios del ETL/consultas.
- `src/routes/api/analytics/recalcular/+server.ts` (nuevo): `POST`, solo ADMIN.
- `src/routes/api/analytics/predicciones/+server.ts` (nuevo): `GET`, solo ADMIN.
- `src/routes/(app)/predicciones/+page.server.ts` y `+page.svelte` (nuevos).
- `src/lib/config/navegacion.ts`: entrada "Predicciones" solo ADMIN.
- `src/lib/server/permisos.ts`: sin cambios de matriz; se valida `rol === 'ADMIN'` igual que `/reportes`.

## Plan de implementación

1. Crear `sql/16-prediccion-demanda.sql` con esquema, enum, tablas e índices (todo `IF NOT EXISTS`). Ejecutarlo manualmente. Verificación: `SELECT * FROM analytics.etl_runs` devuelve 0 filas y se puede volver a ejecutar sin error.
2. Crear `src/schema-analytics.ts` con `pgSchema("analytics")` y las 4 tablas. Verificación: `npm run check` pasa.
3. Crear `src/lib/server/analytics.ts` con las constantes y `recalcularAnalytics()`: inserta corrida `EN_CURSO`, consolida `sales_history_daily` desde `ventas`/`venta_items` (solo `COMPLETADA`, con `ON CONFLICT`), recalcula `demand_forecasts` y `reorder_recommendations` por lotes de 100 presentaciones, y cierra la corrida como `EXITO` con `filasProcesadas`. Verificación: ejecutar la función y ver filas en las 4 tablas; ejecutarla dos veces y no duplicar filas.
4. Crear los endpoints `POST /api/analytics/recalcular` y `GET /api/analytics/predicciones` con guarda ADMIN. Verificación: `GET` devuelve JSON con pronósticos y reorden; `POST` responde 403 a un CAJERO.
5. Crear `/predicciones` con `load` que lee las recomendaciones y los pronósticos, y dispara el recálculo si la última corrida `EXITO` tiene más de 24 h. Botón "Recalcular" que llama al `POST`. Verificación: abrir la página muestra la tabla y, si está vieja, recalcula sola.
6. Agregar la entrada "Predicciones" a la navegación, visible solo para ADMIN. Verificación: un CAJERO no la ve.
7. Correr `npm run check` y `npm run build`, y una prueba manual con ventas de prueba de un solo producto.

## Criterios de aceptación

- [x] `sql/16-prediccion-demanda.sql` se ejecuta dos veces seguidas sin error y solo crea objetos dentro de `analytics`.
- [x] El SQL no contiene `ALTER`, `UPDATE`, `DELETE`, `DROP` ni `TRUNCATE` sobre nada fuera de `analytics.*`.
- [x] Una venta de prueba queda en `analytics.sales_history_daily` con la fecha correcta; ejecutar el ETL de nuevo no duplica filas.
- [x] Una presentación sin ventas en 30 días tiene pronóstico 0, σ 0 y ROP calculado sin NaN ni división entre cero.
- [x] El pronóstico a 7 días de una presentación con ventas conocidas coincide con el WMA lineal de los últimos 7 días contando días sin venta como 0.
- [x] `reorder_recommendations.puntoReorden = demandaDiariaMedia × 7 + stockSeguridad`.
- [x] `cantidadSugerida` es un entero ≥ 1 cuando `stockActual < puntoReorden`, y 0 cuando `stockActual ≥ puntoReorden`.
- [x] Una presentación con stock 0 o con solicitud PENDIENTE (SPEC 14) tiene `faltante = true`.
- [x] Una presentación con lote DISPONIBLE que vence en ≤ 90 días tiene `diasParaVencer` con los días restantes.
- [x] `analytics.etl_runs` registra `estado`, `inicioEn`, `finEn`, `filasProcesadas`; una corrida con error queda en `ERROR` con `mensaje`.
- [x] `POST /api/analytics/recalcular` responde 403 para CAJERO y FARMACEUTICO.
- [x] `/predicciones` redirige o responde 403 para no-ADMIN.
- [x] Si la última corrida EXITO tiene más de 24 h, abrir `/predicciones` dispara el recálculo automáticamente.
- [x] `npm run check` pasa.
- [x] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** granularidad por presentación. El stock, el FEFO y las ventas viven a nivel presentación; una fila por producto perdería precisión en el ROP.
- **Sí:** esquema `analytics` en la misma base de datos. Aislamiento sin operar dos BD en un equipo limitado.
- **Sí:** SQL set-based + servicio fino. Cálculo en conjunto dentro de PostgreSQL y lotes de 100: mínima RAM en la app.
- **Sí:** WMA con pesos lineales, ventana 30 días, z = 1.65 y lead time 7 como constantes en código. Determinista y sin tablas de parámetros que mantener.
- **Sí:** consolidar todo el histórico en `sales_history_daily` y usar solo 30 días para el cálculo.
- **Sí:** endpoint manual + auto-recálculo al consultar si la data tiene más de 24 h. Sin procesos de fondo.
- **Sí:** página `/predicciones` solo ADMIN, como `/reportes`.
- **Sí:** numeración 16, aunque exista `sql/16-ajustes-inventario.sql` sin spec (slugs distintos, sin colisión real de contenido).
- **No:** segunda base de datos. La regla es un solo esquema aislado.
- **No:** claves foráneas de `analytics` hacia `public.*`. Permite dropear y recrear el esquema analytics sin tocar el dominio.
- **No:** cálculo en TypeScript. Traería todo el historial a la app y consumiría más RAM/CPU.
- **No:** cron programado. Un proceso de fondo constante no conviene en el equipo objetivo.
- **No:** tabla de parámetros editable. Si hace falta ajustar lead time o z, se cambia la constante.
- **No:** IA externa, regresión o estacionalidad. Promedios ponderados son suficientes y verificables.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Doble clic en "Recalcular" lanza dos ETL a la vez | Se rechaza si ya existe una corrida `EN_CURSO` reciente; cada corrida tiene su fila en `etl_runs`. |
| `sales_history_daily` crece sin límite | Es 1 fila por presentación × día; el cálculo usa solo 30 días con índice en `fecha`. |
| Ventas anuladas contaminan el pronóstico | El ETL solo lee `ventas.estado = 'COMPLETADA'`. |
| Productos sin historial generan filas ruidosas | Solo entran activos, no-servicio y con presentación activa; sin rotación el pronóstico es 0 y `requiereReorden` se evalúa contra el stock. |
| SQL fuera de `analytics` por error | Criterio de aceptación que revisa el script completo antes de aprobar. |

## Lo que **no** está en este spec

- Segunda base de datos o esquema fuera de `analytics`.
- Modificar tablas del dominio (productos, ventas, inventario, lotes, clientes).
- Notificaciones, cron o procesos de fondo.
- Órdenes de compra, proveedores o costos.
- UI para editar parámetros del cálculo.
- IA, machine learning o estacionalidad.
