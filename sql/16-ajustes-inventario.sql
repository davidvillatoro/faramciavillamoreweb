-- SPEC 04: historial de ajustes de inventario
-- Ejecutar manualmente sobre la base de datos (no usar drizzle-kit).

BEGIN;

CREATE TABLE IF NOT EXISTS ajustes_inventario (
  id text PRIMARY KEY,
  "inventarioId" text NOT NULL REFERENCES inventarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  "loteId" text NOT NULL REFERENCES lotes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  "usuarioId" text NOT NULL REFERENCES usuarios(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  "cantidadAnterior" integer NOT NULL,
  "cantidadNueva" integer NOT NULL,
  motivo text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ajustes_inventario_lote_creado_idx
  ON ajustes_inventario ("loteId", "createdAt");

CREATE INDEX IF NOT EXISTS ajustes_inventario_creado_idx
  ON ajustes_inventario ("createdAt");

COMMIT;
