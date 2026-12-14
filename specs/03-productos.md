# SPEC 03 — Productos y presentaciones

> **Estado:** Aprobado
> **Depende de:** SPEC 02
> **Fecha:** 2026-12-11
> **Objetivo:** Gestionar productos, sus presentaciones comerciales y su composición por componentes, con búsqueda y control por rol.

## Alcance

**Incluye:**

- CRUD de productos con campos: nombre, descripción, código, categoría, laboratorio, `requiereReceta`, `controlEspecial`, `esServicio`, `activo`.
- Gestión de presentaciones (`presentaciones_producto`) por producto: tipo de presentación, unidad de medida, `precioVenta`, `precioCosto`, `margenPorcentaje`, `codigoBarras`, `stockMinimo`, `activo`.
- Gestión de composición (`productos_componentes`): asociar componentes del catálogo SPEC 02 a un producto, sin duplicados.
- Búsqueda de productos por nombre, código, componente, categoría y laboratorio.
- Filtros por `activo`, `requiereReceta`, `controlEspecial`, `esServicio`, categoría, laboratorio.
- Orden, paginación, estado vacío y animaciones.
- Vista detalle `(app)/productos/[id]` con presentaciones y componentes.
- Validación server-side y por rol.
- `updatedAt` actualizado; `createdAt` fijo; `id` UUID.
- `precioVenta` numérico obligatorio `> 0`; `precioCosto`, si se envía, `>= 0`.
- `margenPorcentaje`, si se envía, numérico `>= -100`; si `margenPorcentaje` está presente, se respeta; si no, se calcula informativo `((precioVenta - precioCosto) / precioVenta) * 100` cuando hay `precioCosto`.
- `codigoBarras`, si se envía, `trim`, máximo 50 caracteres; no se permiten duplicados entre presentaciones activas.
- `stockMinimo` entero `>= 0`.
- `codigo`, si se envía, `trim`, máximo 50 caracteres; no duplicado por producto activo.

**Fuera de alcance (para specs posteriores):**

- Lotes, fechas de vencimiento, `cantidad`, `cantidadDisponible`, ajustes de inventario (SPEC 04).
- Consumo FEFO en venta (SPEC 05).
- Venta, recibos y anulación (SPEC 05, SPEC 06).
- Importación masiva de productos.
- Escaneo de código de barras con cámara (la búsqueda por `codigoBarras` sí está incluida).
- Conversión de unidades entre presentaciones.
- Fotos de producto.
- Precios diferenciados por cliente o promociones.

## Modelo de datos

No se crean tablas; se reutiliza `src/schema.ts`. Esta feature **no introduce cambios obligatorios de esquema**.

```ts
// productos
{
  id, nombre, descripcion?, codigo?,
  requiereReceta, controlEspecial, esServicio, activo,
  categoriaId?, laboratorioId?, createdAt, updatedAt,
}

// presentaciones_producto
{
  id, productoId, tipoPresentacionId, unidadMedidaId,
  precioVenta, precioCosto?, margenPorcentaje?,
  codigoBarras?, stockMinimo, activo, createdAt, updatedAt,
}

// productos_componentes
{ productoId, componenteId, createdAt }
```

Reglas:

- `productosComponentes` reemplaza el conjunto completo al guardar la composición; no hay duplicados `(productoId, componenteId)`.
- `componenteId` debe referenciar un componente `activo` del SPEC 02.
- `tipoPresentacionId` y `unidadMedidaId` deben referenciar registros `activo`.
- `categoriaId`, si se envía, debe referenciar categoría `activo`; `laboratorioId`, si se envía, debe referenciar laboratorio `activo`.
- `productos.esServicio = true` implica que no se crea inventario en SPEC 04; no se prohíbe crear presentaciones.
- Desactivar un producto (`activo=false`) no borra sus presentaciones, pero las excluye del POS.
- Desactivar una presentación (`activo=false`) la excluye del POS sin borrar inventario.
- No se borra físicamente un producto si tiene lotes o ventas; se desactiva.

## Archivos afectados

- `src/routes/(app)/productos/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/productos/[id]/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/productos/nuevo/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/productos/[id]/editar/+page.svelte`, `+page.server.ts`.
- `src/lib/server/productos.ts`.
- `src/lib/server/presentaciones.ts`.
- `src/lib/validacion/producto.ts`.
- `src/lib/components/ProductoForm.svelte`, `PresentacionForm.svelte`, `ComponentePicker.svelte`, `BuscadorProductos.svelte`, `BadgeFlag.svelte`.
- `src/lib/config/navegacion.ts` (activar entrada "Productos").

## Plan de implementación

1. Crear `src/lib/server/productos.ts` con `listarProductos`, `obtenerProducto`, `crearProducto`, `actualizarProducto`, `alternarActivo`, `listarComponentesSeleccionados`. Verificación: listar productos reales con conteo de presentaciones.
2. Implementar listado `(app)/productos` con búsqueda, filtros, paginación, orden y accesos a crear/editar. Verificación: buscar por nombre o código reduce resultados.
3. Implementar formulario `ProductoForm` con campos base, categoría y laboratorio cargados desde SPEC 02, flags y validación. Verificación: crear producto mínimo válido guarda en `productos`.
4. Implementar `PresentacionForm` anidado o sección detalle para crear/editar/desactivar presentaciones con precios, margen, código de barras, stock mínimo, tipo y unidad. Verificación: crear una presentación válida aparece en el detalle.
5. Implementar `ComponentePicker` para asociar componentes; guardar conjunto sin duplicados. Verificación: marcar dos componentes guarda dos filas en `productos_componentes`.
6. Implementar acciones `crear`, `actualizar`, `alternarActivo`, `crearPresentacion`, `actualizarPresentacion`, `alternarPresentacion`, `guardarComponentes`. Verificación: cada acción responde con éxito o error claro.
7. Proteger mutaciones con `requerirPuedeModificar()` (`ADMIN` o `FARMACEUTICO`); lectura para todos los roles autenticados. Verificación: `CAJERO` no puede crear ni editar.
8. Conectar `BuscadorProductos` reutilizable para POS futuro con `codigoBarras`, `nombre`, `codigo`. Verificación: la función `buscarProductos(texto)` encuentra por `codigoBarras`.

## Criterios de aceptación

- [ ] `/productos` lista productos reales con nombre, código, categoría, laboratorio, número de presentaciones y estado.
- [ ] Se puede crear, editar, activar/desactivar productos.
- [ ] Se puede crear, editar, activar/desactivar presentaciones por producto.
- [ ] `precioVenta` inválido (0, negativo, no numérico) es rechazado.
- [ ] `precioCosto` negativo es rechazado.
- [ ] `stockMinimo` negativo o no entero es rechazado.
- [ ] `codigoBarras` duplicado en presentación activa es rechazado.
- [ ] `codigo` duplicado en producto activo es rechazado.
- [ ] `requiereReceta`, `controlEspecial`, `esServicio` persisten como booleanos.
- [ ] `categoriaId`, `laboratorioId`, `tipoPresentacionId`, `unidadMedidaId` inválidos son rechazados.
- [ ] Composición de componentes no permite duplicados y solo referencia componentes activos.
- [ ] Búsqueda encuentra por nombre, código, código de barras, componente, categoría y laboratorio.
- [ ] `CAJERO` solo lee; `ADMIN` y `FARMACEUTICO` pueden modificar.
- [ ] No se borra físicamente ningún producto con historial.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** presentaciones siempre ligadas a un producto; no hay productos sin al menos poder crear presentaciones después.
- **Sí:** `productos_componentes` guarda el conjunto sin duplicados, reemplazo total en `guardarComponentes`.
- **No:** conversión automática de unidades; cada presentación guarda su `unidadMedidaId`.
- **No:** tabla de precios históricos; `precioVenta` actual por presentación.
- **Sí:** `margenPorcentaje` opcional; si falta se calcula para mostrar.
- **No:** fotos; pospuesto.
- **Sí:** soft-delete con `activo`, nunca eliminación física si hay historial.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Producto sin presentaciones no puede venderse | La UI marca "Sin presentaciones" y permite agregar. |
| Códigos de barras duplicados | Verificar antes de guardar; rechazar duplicados. |
| Precio costo vs venta inconsistente | No bloquear margen negativo; mostrar advertencia visual. |
| Componente desactivado en producto viejo | Permitir verlo pero bloquear agregarlo; mostrar advertencia. |

## Lo que **no** está en este spec

- Inventario, lotes, FEFO, ajustes de stock.
- Punto de venta, ventas, recibos.
- Reportes de rentabilidad.
- Importación/exportación.
- Fotos, variantes complejas, promociones.
