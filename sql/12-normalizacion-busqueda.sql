-- SPEC 12: normalización de textos y búsqueda inteligente
-- Ejecutar manualmente sobre la base de datos (no usar drizzle-kit).

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Función inmutable para poder indexar con unaccent.
CREATE OR REPLACE FUNCTION unaccent_inmutable(text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT AS
$$ SELECT public.unaccent('public.unaccent', $1) $$;

-- Índices trigram para búsqueda por nombre (con y sin acento).
CREATE INDEX IF NOT EXISTS productos_nombre_trgm
  ON productos USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS categorias_nombre_trgm
  ON categorias USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS laboratorios_nombre_trgm
  ON laboratorios USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS componentes_nombre_trgm
  ON componentes USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS clientes_nombre_trgm
  ON clientes USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS usuarios_nombre_trgm
  ON usuarios USING gin (unaccent_inmutable(lower(nombre)) gin_trgm_ops);

-- Normalización única de datos existentes (solo campos de texto; no toca códigos, abreviaturas, teléfonos, cédulas, NIT, números de lote, ubicación ni campos FEL/XML).
UPDATE productos
SET
  nombre = lower(trim(nombre)),
  descripcion = NULLIF(lower(trim(descripcion)), ''),
  updated_at = NOW();

UPDATE categorias
SET
  nombre = lower(trim(nombre)),
  descripcion = NULLIF(lower(trim(descripcion)), ''),
  updated_at = NOW();

UPDATE laboratorios
SET
  nombre = lower(trim(nombre)),
  pais = NULLIF(lower(trim(pais)), ''),
  contacto = NULLIF(lower(trim(contacto)), ''),
  email = NULLIF(lower(trim(email)), ''),
  updated_at = NOW();

UPDATE componentes
SET
  nombre = lower(trim(nombre)),
  descripcion = NULLIF(lower(trim(descripcion)), ''),
  updated_at = NOW();

UPDATE tipos_presentacion
SET
  nombre = lower(trim(nombre)),
  descripcion = NULLIF(lower(trim(descripcion)), ''),
  updated_at = NOW();

UPDATE unidades_medida
SET
  nombre = lower(trim(nombre)),
  descripcion = NULLIF(lower(trim(descripcion)), ''),
  updated_at = NOW();

UPDATE clientes
SET
  nombre = lower(trim(nombre)),
  direccion = NULLIF(lower(trim(direccion)), ''),
  email = NULLIF(lower(trim(email)), ''),
  updated_at = NOW();

UPDATE usuarios
SET
  nombre = lower(trim(nombre)),
  email = lower(trim(email)),
  updated_at = NOW();

UPDATE ventas
SET
  nombre_receptor = NULLIF(lower(trim(nombre_receptor)), ''),
  direccion_receptor = NULLIF(lower(trim(direccion_receptor)), '');

COMMIT;
