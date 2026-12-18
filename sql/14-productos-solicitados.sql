-- SPEC 14: productos solicitados
-- Ejecutar manualmente sobre la base de datos (no usar drizzle-kit).

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_solicitud') THEN
    CREATE TYPE estado_solicitud AS ENUM ('PENDIENTE', 'ATENDIDO', 'DESCARTADO');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS productos_solicitados (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  "cantidadClientes" integer NOT NULL DEFAULT 1,
  estado estado_solicitud NOT NULL DEFAULT 'PENDIENTE',
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS productos_solicitados_nombre_unico
  ON productos_solicitados (nombre);

COMMIT;
