-- SPEC 16: predicción de demanda y reorden (esquema analytics)
-- Ejecutar manualmente sobre la base de datos (no usar drizzle-kit).
-- Idempotente: se puede ejecutar tantas veces como se quiera.
-- Solo crea objetos dentro de analytics.*; nunca toca tablas del dominio.

BEGIN;

CREATE SCHEMA IF NOT EXISTS analytics;

-- Enum de estado de ejecuciones del ETL.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'estado_ejecucion' AND n.nspname = 'analytics'
  ) THEN
    CREATE TYPE analytics.estado_ejecucion AS ENUM ('EN_CURSO', 'EXITO', 'ERROR');
  END IF;
END $$;

-- Historial diario consolidado por presentación (1 fila por presentación × día).
CREATE TABLE IF NOT EXISTS analytics.sales_history_daily (
  "presentacionId" text NOT NULL,
  fecha date NOT NULL,
  unidades integer NOT NULL DEFAULT 0,
  transacciones integer NOT NULL DEFAULT 0,
  ingresos double precision NOT NULL DEFAULT 0,
  "actualizadoEn" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT pk_sales_history_daily PRIMARY KEY ("presentacionId", fecha)
);

CREATE INDEX IF NOT EXISTS idx_sales_history_fecha
  ON analytics.sales_history_daily (fecha);

-- Pronósticos por presentación y horizonte (PK compuesta = idempotencia).
CREATE TABLE IF NOT EXISTS analytics.demand_forecasts (
  "presentacionId" text NOT NULL,
  "horizonteDias" integer NOT NULL,
  "pronosticoDiario" double precision NOT NULL DEFAULT 0,
  "pronosticoTotal" double precision NOT NULL DEFAULT 0,
  "mediaDiaria" double precision NOT NULL DEFAULT 0,
  "desviacionEstandar" double precision NOT NULL DEFAULT 0,
  "ventanaDias" integer NOT NULL DEFAULT 30,
  metodo text NOT NULL DEFAULT 'WMA_LINEAL',
  "calculadoEn" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT pk_demand_forecasts PRIMARY KEY ("presentacionId", "horizonteDias")
);

-- Recomendaciones de reorden (1 fila por presentación).
CREATE TABLE IF NOT EXISTS analytics.reorder_recommendations (
  "presentacionId" text PRIMARY KEY,
  "demandaDiariaMedia" double precision NOT NULL DEFAULT 0,
  "desviacionEstandar" double precision NOT NULL DEFAULT 0,
  "stockSeguridad" double precision NOT NULL DEFAULT 0,
  "leadTimeDias" integer NOT NULL DEFAULT 7,
  "puntoReorden" double precision NOT NULL DEFAULT 0,
  "stockActual" integer NOT NULL DEFAULT 0,
  "cantidadSugerida" integer NOT NULL DEFAULT 0,
  "requiereReorden" boolean NOT NULL DEFAULT false,
  "diasParaVencer" integer,
  faltante boolean NOT NULL DEFAULT false,
  "calculadoEn" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reorden_requiere
  ON analytics.reorder_recommendations ("requiereReorden");

-- Bitácora de ejecuciones del ETL.
CREATE TABLE IF NOT EXISTS analytics.etl_runs (
  id text PRIMARY KEY,
  tipo text NOT NULL DEFAULT 'COMPLETO',
  estado analytics.estado_ejecucion NOT NULL DEFAULT 'EN_CURSO',
  "inicioEn" timestamp NOT NULL DEFAULT now(),
  "finEn" timestamp,
  "filasProcesadas" integer NOT NULL DEFAULT 0,
  mensaje text
);

-- ============ FUNCIONES DEL ETL (SPEC 16) ============
-- Set-based dentro de analytics.*; solo leen tablas del dominio (public.*).

-- 1) Consolidar el historial diario desde ventas/venta_items.
--    Solo ventas COMPLETADA; unidades = COALESCE(cantidadUnidades, cantidad).
--    Idempotente por la PK (presentacionId, fecha).
CREATE OR REPLACE FUNCTION analytics.consolidar_historial()
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  filas integer;
BEGIN
  INSERT INTO analytics.sales_history_daily
    ("presentacionId", fecha, unidades, transacciones, ingresos, "actualizadoEn")
  SELECT
    base."presentacionId",
    base.fecha,
    base.unidades,
    base.transacciones,
    base.ingresos,
    -- UTC: la app escribe timestamps con Date de JS (hora UTC), no con now() local.
    (now() AT TIME ZONE 'utc')
  FROM (
    SELECT
      vi."presentacionId" AS "presentacionId",
      (v.fecha)::date AS fecha,
      SUM(COALESCE(vi."cantidadUnidades", vi.cantidad))::integer AS unidades,
      COUNT(DISTINCT v.id)::integer AS transacciones,
      SUM(vi.subtotal)::double precision AS ingresos
    FROM public.venta_items vi
    INNER JOIN public.ventas v ON v.id = vi."ventaId"
    WHERE v.estado = 'COMPLETADA'
    GROUP BY vi."presentacionId", (v.fecha)::date
  ) AS base
  ON CONFLICT ("presentacionId", fecha) DO UPDATE SET
    unidades = EXCLUDED.unidades,
    transacciones = EXCLUDED.transacciones,
    ingresos = EXCLUDED.ingresos,
    "actualizadoEn" = (now() AT TIME ZONE 'utc');

  GET DIAGNOSTICS filas = ROW_COUNT;
  RETURN filas;
END $$;

-- 2) Pronósticos WMA por presentación (lote) para los horizontes 7/14/30.
--    Ventana = horizonte; pesos lineales 1..N con el día más reciente = N;
--    los días sin fila en sales_history_daily entran como 0.
--    Protegido contra división por cero: SUM(peso) va con NULLIF.
--    (DROP confinado a analytics.*: cambia la firma respecto de la v1.)
DROP FUNCTION IF EXISTS analytics.calcular_pronosticos(text[], integer);
CREATE OR REPLACE FUNCTION analytics.calcular_pronosticos(
  p_presentaciones text[]
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  horizonte integer;
  filas_lote integer;
  filas integer := 0;
BEGIN
  FOREACH horizonte IN ARRAY ARRAY[7, 14, 30] LOOP
    INSERT INTO analytics.demand_forecasts
      ("presentacionId", "horizonteDias", "pronosticoDiario", "pronosticoTotal",
       "mediaDiaria", "desviacionEstandar", "ventanaDias", metodo, "calculadoEn")
    SELECT
      s."presentacionId",
      horizonte,
      -- WMA lineal: peso del día más reciente = N (el horizonte).
      -- Ojo: sin el casteo a double precision sería división entera (40/28 = 1).
      COALESCE(SUM(s.unidades * s.peso)::double precision / NULLIF(SUM(s.peso), 0), 0),
      (COALESCE(SUM(s.unidades * s.peso)::double precision / NULLIF(SUM(s.peso), 0), 0) * horizonte)::double precision,
      COALESCE(AVG(s.unidades), 0)::double precision,
      COALESCE(STDDEV_POP(s.unidades), 0)::double precision,
      horizonte,
      'WMA_LINEAL',
      (now() AT TIME ZONE 'utc')
    FROM (
      SELECT
        ids."presentacionId",
        COALESCE(sh.unidades, 0) AS unidades,
        -- Peso lineal: hoy recibe N, el día más antiguo de la ventana recibe 1.
        horizonte - serie.offset_dias AS peso
      FROM unnest(p_presentaciones) AS ids("presentacionId")
      CROSS JOIN generate_series(0, horizonte - 1) AS serie(offset_dias)
      LEFT JOIN analytics.sales_history_daily sh
        ON sh."presentacionId" = ids."presentacionId"
       AND sh.fecha = (CURRENT_DATE - serie.offset_dias)
    ) AS s
    GROUP BY s."presentacionId"
    ON CONFLICT ("presentacionId", "horizonteDias") DO UPDATE SET
      "pronosticoDiario" = EXCLUDED."pronosticoDiario",
      "pronosticoTotal" = EXCLUDED."pronosticoTotal",
      "mediaDiaria" = EXCLUDED."mediaDiaria",
      "desviacionEstandar" = EXCLUDED."desviacionEstandar",
      "ventanaDias" = EXCLUDED."ventanaDias",
      metodo = EXCLUDED.metodo,
      "calculadoEn" = (now() AT TIME ZONE 'utc');

    GET DIAGNOSTICS filas_lote = ROW_COUNT;
    filas := filas + filas_lote;
  END LOOP;

  RETURN filas;
END $$;

-- 3) Recomendaciones de reorden por presentación (lote).
--    Stock de seguridad = z × σ_población(ventana) × √lead time.
--    ROP = demanda media diaria × lead time + stock de seguridad.
--    Faltante = stock 0 o solicitud PENDIENTE por nombre normalizado (SPEC 14).
DROP FUNCTION IF EXISTS analytics.calcular_reorden(text[], integer, integer, double precision, integer);
CREATE OR REPLACE FUNCTION analytics.calcular_reorden(
  p_presentaciones text[],
  p_ventana_dias integer DEFAULT 30,
  p_lead_time_dias integer DEFAULT 7,
  p_z double precision DEFAULT 1.65
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  filas integer;
BEGIN
  INSERT INTO analytics.reorder_recommendations
    ("presentacionId", "demandaDiariaMedia", "desviacionEstandar", "stockSeguridad",
     "leadTimeDias", "puntoReorden", "stockActual", "cantidadSugerida",
     "requiereReorden", "diasParaVencer", faltante, "calculadoEn")
  SELECT
    ids."presentacionId",
    COALESCE(stats.media, 0),
    COALESCE(stats.sigma, 0),
    p_z * COALESCE(stats.sigma, 0) * sqrt(p_lead_time_dias::double precision),
    p_lead_time_dias,
    -- Punto de reorden = demanda media diaria × lead time + stock de seguridad.
    COALESCE(stats.media, 0) * p_lead_time_dias
      + p_z * COALESCE(stats.sigma, 0) * sqrt(p_lead_time_dias::double precision),
    COALESCE(stock.cantidad, 0)::integer,
    CASE
      WHEN COALESCE(stock.cantidad, 0)::double precision
           < (COALESCE(stats.media, 0) * p_lead_time_dias
              + p_z * COALESCE(stats.sigma, 0) * sqrt(p_lead_time_dias::double precision))
      THEN GREATEST(
        CEIL((COALESCE(stats.media, 0) * p_lead_time_dias
              + p_z * COALESCE(stats.sigma, 0) * sqrt(p_lead_time_dias::double precision))
             - COALESCE(stock.cantidad, 0))::integer,
        1
      )
      ELSE 0
    END,
    COALESCE(stock.cantidad, 0)::double precision
      < (COALESCE(stats.media, 0) * p_lead_time_dias
         + p_z * COALESCE(stats.sigma, 0) * sqrt(p_lead_time_dias::double precision)),
    -- Días hasta el vencimiento del lote DISPONIBLE más próximo (FEFO).
    fefo.dias_para_vencer,
    (COALESCE(stock.cantidad, 0) = 0 OR sol.solicitud_pendiente),
    (now() AT TIME ZONE 'utc')
  FROM unnest(p_presentaciones) AS ids("presentacionId")
  LEFT JOIN LATERAL (
    SELECT
      AVG(d.unidades) AS media,
      STDDEV_POP(d.unidades) AS sigma
    FROM (
      SELECT COALESCE(sh.unidades, 0) AS unidades
      FROM generate_series(0, p_ventana_dias - 1) AS serie(offset_dias)
      LEFT JOIN analytics.sales_history_daily sh
        ON sh."presentacionId" = ids."presentacionId"
       AND sh.fecha = (CURRENT_DATE - serie.offset_dias)
    ) AS d
  ) AS stats ON true
  LEFT JOIN LATERAL (
    SELECT SUM(i.cantidad) AS cantidad
    FROM public.inventarios i
    WHERE i."presentacionId" = ids."presentacionId"
  ) AS stock ON true
  LEFT JOIN LATERAL (
    SELECT ((MIN(l."fechaVencimiento"))::date - CURRENT_DATE) AS dias_para_vencer
    FROM public.inventarios i
    INNER JOIN public.lotes l ON l.id = i."loteId"
    WHERE i."presentacionId" = ids."presentacionId"
      AND l.estado = 'DISPONIBLE'
  ) AS fefo ON true
  LEFT JOIN LATERAL (
    SELECT EXISTS (
      SELECT 1
      FROM public.presentaciones_producto pp
      INNER JOIN public.productos pr ON pr.id = pp."productoId"
      WHERE pp.id = ids."presentacionId"
        AND EXISTS (
          SELECT 1
          FROM public.productos_solicitados ps
          WHERE ps.estado = 'PENDIENTE'
            AND ps.nombre = lower(trim(pr.nombre))
        )
    ) AS solicitud_pendiente
  ) AS sol ON true
  ON CONFLICT ("presentacionId") DO UPDATE SET
    "demandaDiariaMedia" = EXCLUDED."demandaDiariaMedia",
    "desviacionEstandar" = EXCLUDED."desviacionEstandar",
    "stockSeguridad" = EXCLUDED."stockSeguridad",
    "leadTimeDias" = EXCLUDED."leadTimeDias",
    "puntoReorden" = EXCLUDED."puntoReorden",
    "stockActual" = EXCLUDED."stockActual",
    "cantidadSugerida" = EXCLUDED."cantidadSugerida",
    "requiereReorden" = EXCLUDED."requiereReorden",
    "diasParaVencer" = EXCLUDED."diasParaVencer",
    faltante = EXCLUDED.faltante,
    "calculadoEn" = (now() AT TIME ZONE 'utc');

  GET DIAGNOSTICS filas = ROW_COUNT;
  RETURN filas;
END $$;

COMMIT;
