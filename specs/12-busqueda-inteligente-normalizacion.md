# SPEC 12 — Búsqueda inteligente y normalización de textos

> **Estado:** Borrador
> **Depende de:** SPEC 03, SPEC 05
> **Fecha:** 2026-12-16
> **Objetivo:** Guardar en minúscula los textos de catálogo y personas, mostrarlos con la primera letra en mayúscula y hacer que todos los buscadores toleren errores, acentos y mayúsculas mientras se escribe.

## Por qué existe este spec

Los buscadores actuales usan `ilike` sobre el texto tal como se guardó. Un error de tipeo ("parasetamol"), una diferencia de acento ("acetaminofen" contra "acetaminofén") o un término corto devuelven cero resultados. Además, cada buscador exige pulsar "Buscar" y los datos se guardan con mayúsculas mezcladas. Este spec unifica el tratamiento del texto.

## Alcance

**Incluye:**

- Helpers compartidos en `src/lib/texto.ts`: `normalizarTexto`, `normalizarTextoOpcional`, `formatearTextoVisible` (primera letra de la frase) y `prepararBusqueda` (trim, minúscula, sin acentos, escape de `%` y `_`).
- Normalización al guardar en: `productos` (nombre, descripción), `categorias` (nombre, descripción), `laboratorios` (nombre, país, contacto), `componentes` (nombre, descripción), `tipos_presentacion` (nombre, descripción), `unidades_medida` (nombre, descripción), `clientes` (nombre, dirección), `usuarios` (nombre), `ventas` (nombreReceptor, direccionReceptor). Emails en minúscula.
- Quedan intactos: `codigo`, `codigoBarras`, `abreviatura`, `cedula`, `telefono`, `nitReceptor`, `numero` de lote, `ubicacion`, XML y campos FEL.
- `formatearTextoVisible` en listados, POS, recibos y reportes.
- Búsqueda con `pg_trgm` + `unaccent`, con `ILIKE` como respaldo y orden por similitud.
- Búsqueda en vivo con debounce de 300 ms, mínimo 2 caracteres (1 en POS para códigos de barras), usando `goto(url, { replaceState: true, keepFocus: true, noScroll: true })`.
- Páginas con búsqueda en vivo: POS, productos, inventario, clientes, ventas, los 5 catálogos y usuarios. Reportes conserva "Aplicar filtros".
- Normalización única de los datos existentes con SQL.

**Fuera de alcance (for future specs / no incluido):**

- Búsqueda semántica o por voz.
- Nuevas columnas de búsqueda o tablas de sinónimos.
- Cambiar los campos `codigo` y `codigoBarras`.
- Búsqueda en vivo dentro de reportes.

## Modelo de datos

No crea tablas ni columnas. Cambios de base de datos, aplicados manualmente:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION unaccent_inmutable(text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT AS
$$ SELECT public.unaccent('public.unaccent', $1) $$;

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
```

Y un `UPDATE` de una sola vez por cada columna de texto listada, con `lower(trim(...))`.

## Archivos afectados

- `src/lib/texto.ts` (nuevo).
- `src/lib/server/busqueda.ts` (nuevo): patrón fuzzy y condición `ILIKE OR similarity`.
- `src/lib/components/BuscadorEnVivo.svelte` (nuevo).
- `src/lib/server/productos.ts`, `pos.ts`, `catalogos.ts`, `clientes.ts`, `usuarios.ts`, `ventas.ts`, `reportes.ts`, `reportes/ventas.ts`.
- `src/lib/validacion/*` y `src/routes/login/+page.server.ts` (registro).
- Páginas: `(app)/pos`, `(app)/productos`, `(app)/inventario`, `(app)/clientes`, `(app)/ventas`, `(app)/catalogos/*`, `(app)/usuarios`.
- `sql/12-normalizacion-busqueda.sql` (nuevo).

## Plan de implementación

1. Crear `src/lib/texto.ts` con los helpers. Verificación: `normalizarTexto('  Paracetamol 500 MG ')` devuelve `paracetamol 500 mg`; `formatearTextoVisible` devuelve `Paracetamol 500 mg`.
2. Crear `BuscadorEnVivo.svelte` con debounce y `goto`. Verificación: al escribir, la URL cambia sin perder el foco.
3. Aplicar normalización en los módulos de escritura y en las validaciones. Verificación: guardar "JABÓN" deja `jabón` en la base.
4. Aplicar `formatearTextoVisible` en los componentes de listado, POS y recibos.
5. Crear `sql/12-normalizacion-busqueda.sql` con extensiones, función, índices y `UPDATE` de datos existentes.
6. Cambiar las consultas de búsqueda a fuzzy. Verificación: "parasetamol" encuentra "paracetamol".
7. Integrar el buscador en vivo en el POS. Verificación: el carrito no se pierde al buscar.
8. Integrar el buscador en las listas restantes.
9. `npm run check`, `npm run build` y pruebas manuales.

## Criterios de aceptación

- [ ] Guardar "Paracetamol 500 MG" deja `paracetamol 500 mg` en la base y "Paracetamol 500 mg" en pantalla.
- [ ] Buscar "parasetamol" encuentra "paracetamol".
- [ ] Buscar "acetaminofen" encuentra "acetaminofén".
- [ ] Buscar "JABON" encuentra "jabón".
- [ ] En el POS aparecen resultados sin pulsar Buscar, en menos de 1 segundo.
- [ ] El carrito conserva sus líneas mientras se busca.
- [ ] Los códigos y códigos de barras no se alteran.
- [ ] Reportes conserva el botón "Aplicar filtros".
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** `pg_trgm` + `unaccent`. Tolera letras cambiadas y acentos.
- **Sí:** minúscula en la base y formato al mostrar. La base queda comparable y la UI legible.
- **Sí:** función `unaccent_inmutable` para poder indexar. `unaccent` por sí solo no es `IMMUTABLE`.
- **Sí:** un solo componente de buscador reutilizable.
- **Sí:** `goto` con `replaceState` en lugar de un endpoint JSON. Evita duplicar la lógica de carga.
- **No:** normalizar códigos, teléfonos ni abreviaturas.
- **No:** búsqueda en vivo en reportes.
- **No:** búsqueda semántica.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `unaccent` no es inmutable y rompe el índice | Envolver en `unaccent_inmutable`. |
| Consultas de 1–2 letras no generan trigramas útiles | Respaldo `ILIKE` y mínimo de 2 caracteres fuera del POS. |
| Nombres existentes colisionan al pasar a minúscula | No hay restricción única en nombre; la colisión no rompe la base. |
| Índices GIN aumentan el tamaño de la base | Solo en columnas de nombre usadas por búsqueda. |
| Cambios de esquema aplicados a mano | Script SQL único y versionado en `sql/`. |

## Lo que **no** está en este spec

- Cambios de esquema con drizzle-kit.
- Búsqueda en reportes en vivo.
- Sinónimos o corrección ortográfica con diccionario.
