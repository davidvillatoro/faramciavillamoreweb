# SPEC 07 — Reportes y exportación

> **Estado:** Borrador
> **Depende de:** SPEC 05
> **Fecha:** 2026-12-11
> **Objetivo:** Ofrecer reportes operativos de ventas, productos, inventario, usuarios y clientes, con filtros y exportación a CSV y XLSX.

## Alcance

**Incluye:**

- Página `(app)/reportes`, moderna, con tarjetas de resumen y tablas exportables.
- Filtros comunes: fecha inicio / fecha fin, `metodoPago`, `estado`, usuario, cliente, producto, categoría, laboratorio, rol; rangos predefinidos (hoy, ayer, últimos 7 días, mes, mes anterior, año).
- Reportes de ventas:
  - Resumen diario: ventas `COMPLETADA`, anuladas, `subtotal`, `descuento`, `impuesto`, `total`, ticket promedio, cantidad de ventas, efectivo recibido, cambio.
  - Ventas por período (día, semana, mes).
  - Ventas por `metodoPago`, incluyendo breakdown `pagos` para `MIXTO` (`EFECTIVO`, `TARJETA`, `TRANSFERENCIA`).
  - Ventas por usuario.
  - Ventas por cliente / `nitReceptor`.
  - Ventas por producto: `cantidad`, `subtotal`, `descuento`, `total`, número de ventas.
  - Ventas por presentación.
  - Ventas por categoría y laboratorio.
  - Ventas por lote (`loteId`).
  - Productos más vendidos; productos menos vendidos; productos sin movimiento.
  - Ventas `ANULADA`; ventas `COMPLETADA`; total revertido por anulación.
  - Cierre por día + usuario + `metodoPago`; cierre por usuario; cierre por `metodoPago`.
- Reportes de inventario:
  - Existencias por producto y presentación; existencias por lote; existencias por categoría.
  - Stock bajo (`stockMinimo`); stock cero; productos sin inventario; productos `esServicio`.
  - Lotes disponibles, lotes `VENDIDO`, lotes `VENCIDO`, `DAÑADO`, `RETIRADO`; lotes vencidos con `cantidadDisponible > 0`; lotes próximos a vencer (7/30 días); lotes FEFO.
  - Fechas de vencimiento; valor en costo (`cantidadDisponible * precioCostoUnitario` o `precioCosto` inventario); valor en venta potencial si existe precio.
- Reporte FEFO: lotes ordenados por vencimiento, `cantidadDisponible`, producto, presentación, sugerencia de salida. (No reemplaza SPEC 04.)
- Reporte de rentabilidad simple: `precioUnit - precioCosto` por venta cuando `precioCosto` está disponible; no inventar costo si falta. Margen por producto/presentación cuando hay `precioCosto`.
- Exportación por reporte:
  - CSV UTF-8 con BOM, separador `,`, columnas explícitas, escape correcto, nombre `reporte_YYYY-MM-DD_HH-mm.csv`.
  - XLSX con hoja por sección donde aplique; libro con hojas `Resumen`, `Detalle`, `Pagos`, `Productos`, `Inventario`, `Lotes`, `Cierre`, según reporte.
  - Botones "Exportar CSV" y "Exportar Excel".
- Server endpoints `GET` o acciones de página que devuelven `Content-Type`, `Content-Disposition`, cuerpo.
- Permisos:
  - `CAJERO` puede ver reportes básicos de ventas propias; no puede ver rentabilidad, valor de inventario, usuarios ajenos ni exportar todo. **Decisión concreta:** `CAJERO` accede a `Reportes` pero solo ve ventas `CAJERO`, sin margen/costo; `ADMIN` y `FARMACEUTICO` ven todo. `FARMACEUTICO` puede exportar; `ADMIN` puede todo.
- Filtros validados en servidor; `fechaFin >= fechaInicio`; paginación en tablas; orden; resumen de total de registros.
- Feedback de carga, vacío, error; animaciones; `prefers-reduced-motion`.

**Fuera de alcance (para specs posteriores):**

- FEL reportes oficiales, libros de impuestos legales.
- Contabilidad, asientos contables, conciliación bancaria.
- Kardex inventario persistido.
- Predicción de demanda / machine learning.
- Dashboard ejecutivo nuevo (SPEC 01 ya tiene métricas básicas).
- Email programado, reportes por correo.
- Multi-sucursal.

## Modelo de datos

No se crean tablas; se reutilizan `ventas`, `venta_items`, `pagos`, `productos`, `presentaciones_producto`, `tipos_presentacion`, `unidades_medida`, `categorias`, `laboratorios`, `clientes`, `usuarios`, `inventarios`, `lotes`. Esta feature **no introduce cambios obligatorios de esquema**.

Shape común:

```ts
type ReporteFiltros = {
  fechaInicio?: string; // YYYY-MM-DD o ISO
  fechaFin?: string;    // YYYY-MM-DD o ISO, inclusivo hasta 23:59:59
  metodoPago?: string;
  estado?: string;
  usuarioId?: string;
  clienteId?: string;
  productoId?: string;
  presentacionId?: string;
  categoriaId?: string;
  laboratorioId?: string;
  busqueda?: string;
  limite?: number;
  pagina?: number;
  ordenarPor?: string;
  orden?: "asc" | "desc";
};

type ExportSheet = {
  name: string;
  headers: string[];
  rows: (string | number | boolean | null)[][];
};

type ExportCell = string | number | boolean | null;
```

Convenciones:

- Filtros `fechaInicio` / `fechaFin` operan sobre `ventas.fecha`; `fechaFin` inclusivo.
- Reportes sobre ventas por producto consideran `venta_items`, pero `venta_items` no tiene `createdAt`; se filtran por `ventas.fecha`.
- `ventas.estado='COMPLETADA'` cuenta como venta válida; `ANULADA` no cuenta en ingresos; `PENDIENTE` y `FACTURADA` se incluyen como `PENDIENTE`/`FACTURADA` solo si se piden por `estado`, pero no cuentan como `COMPLETADA`. Reporte separado muestra anuladas.
- `MetodoPago` se toma de `ventas.metodoPago`; `pagos` se usa para breakdown `MIXTO`.
- `subtotal`, `descuento`, `total`, `impuesto` se suman con números no negativos.
- Filas `venta_items` de una misma venta `MIXTO`, repartidas por lote, no inflan `total` si se agrega por venta. Al agregar por producto, sumar `subtotal` por ítem sin repetir `ventas.total`.
- Costo no se inventa; si `precioCostoUnitario`, `precioCosto`, `inventarios.precioCosto`, `presentaciones_producto.precioCosto`, `margenPorcentaje` son `null`, margen se marca `Sin dato` en UI / vacío en CSV.
- `lotes.cantidadDisponible`, `inventarios.cantidad`, `stockMinimo`, `presentaciones_producto.stockMinimo`, `ordenFefo`.
- Productos `esServicio` se excluyen de inventario, pero sus ventas sí aparecen en reportes de venta.
- `VENCIDO` por vista se calcula con `fechaVencimiento < now()`; no se asume que `estado` esté actualizado. Excluye `cantidadDisponible = 0`.
- Todas las cantidades `numeric` de la app son enteros salvo precios `doublePrecision`. (La BD existente usa `integer`; no se inventa stock fraccionado.)
- Salida CSV escapa comillas, comas, saltos; XLSX genera hojas con `xlsx`.

## Archivos afectados

- `src/routes/(app)/reportes/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/reportes/ventas/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/reportes/productos/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/reportes/inventario/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/reportes/cierres/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/reportes/exportar/+server.ts`. (También se permiten acciones `form`.)
- `src/lib/server/reportes.ts`, `src/lib/server/exportacion.ts`, `src/lib/server/reportes/ventas.ts`, `src/lib/server/reportes/inventario.ts`.
- `src/lib/validacion/reportes.ts`.
- `src/lib/components/reportes/ReporteFiltros.svelte`, `KPICard.svelte`, `ReporteTable.svelte`, `ExportActions.svelte`, `ReporteChart.svelte`.
- `src/lib/config/navegacion.ts` (activar entrada "Reportes").
- `package.json` (agregar `xlsx`; verificar API actualizada con Context7 durante implementación).

## Plan de implementación

1. Instalar `xlsx` (SheetJS). Verificar API actualizada (`XLSX.utils.book_new`, `aoa_to_sheet`, `book_append_sheet`, `write`, `writeFile`, `utils.sheet_add_aoa`, `utils.book_append_sheet`, `book_get_sheet_name`, `sheet_add_json`, `XLSX.write`) con Context7. Verificación: generar `.xlsx` con dos hojas.
2. Crear `src/lib/server/exportacion.ts` `generarCsv`, `generarXlsx`, `respuestaCsv`, `respuestaXlsx`, `nombreArchivo`. Verificación: CSV con comas, comillas, acentos; XLSX abre en Excel/LibreOffice.
3. Crear `src/lib/server/reportes.ts` `filtrarVentas`, `ventasPorPeriodo`, `ventasPorMetodoPago`, `ventasPorUsuario`, `ventasPorCliente`, `productosMasVendidos`, `productosMenosVendidos`, `cierres`. Verificación: números coinciden con ventas insertadas.
4. Crear reportes de inventario `stockPorProducto`, `stockPorPresentacion`, `stockPorLote`, `stockBajo`, `stockCero`, `lotesProximos`, `lotesVencidos`, `ordenFEFO`, `valorInventario`. Verificación: producto con inventario insuficiente aparece.
5. Crear `(app)/reportes` con filtros, KPI, accesos a sub-reportes, botones exportar. Verificación: `npm run check` pasa.
6. Implementar `/reportes/ventas`, `/reportes/productos`, `/reportes/inventario`, `/reportes/cierres`. Verificación: filtros por fecha reducen resultados; `MIXTO` desglosa `pagos`.
7. Implementar endpoint `/reportes/exportar` o acciones `exportarCsv`, `exportarXlsx` por reporte. Verificación: archivo descarga con nombre, encabezados, filas.
8. Proteger permisos server-side. Verificación: `CAJERO` no ve costo/margen ni reportes de usuarios ajenos.
9. Activar navegación. Verificación: `npm run check` pasa.

## Criterios de aceptación

- [ ] `/reportes`, `/reportes/ventas`, `/reportes/productos`, `/reportes/inventario`, `/reportes/cierres` funcionan.
- [ ] Filtros por fechas, `metodoPago`, `estado`, usuario, cliente, producto, categoría, laboratorio, texto; rangos predefinidos.
- [ ] `fechaFin >= fechaInicio`; `fechaFin` inclusivo; errores claros.
- [ ] KPIs de ventas `COMPLETADA`, `ANULADA`, `subtotal`, `descuento`, `total`, ticket promedio, número de ventas.
- [ ] `MetodoPago` correctamente desglosado; `MIXTO` usa `pagos`; no infla total por split FEFO por lote.
- [ ] `COMPLETADA` cuenta ingresos; `ANULADA` no; `ANULADA` aparece en reporte de anuladas.
- [ ] Productos más vendidos, productos menos vendidos, productos sin movimiento, ventas por producto, ventas por presentación, ventas por categoría, ventas por laboratorio.
- [ ] Stock bajo, stock cero, existencias, lotes, vencidos, próximos a vencer, FEFO, valor de inventario si hay costo.
- [ ] Cierre por día, usuario, método, día + usuario + método; `CAJERO` restringido a ventas propias y sin costo/margen.
- [ ] `CAJERO` no puede exportar reportes restringidos.
- [ ] `ADMIN`, `FARMACEUTICO` pueden ver y exportar.
- [ ] Export CSV UTF-8 con BOM, encabezados, escaping, `Content-Type`, `Content-Disposition`.
- [ ] Export XLSX con hoja(s), encabezados, filas; `Content-Type` `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- [ ] Nombre de archivo incluye reporte y fecha.
- [ ] Campos sin datos aparecen vacíos, no inventan costo ni FEL.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** `xlsx` (SheetJS) para XLSX + CSV propio.
- **Sí:** exportación por reporte con hoja única o múltiples hojas según `ExportSheet`.
- **Sí:** filtros comunes reutilizables; SQL con `WHERE` construido server-side sin inyección.
- **No:** tablas materializadas, kardex persistido, reportes programados.
- **No:** reportes FEL oficiales.
- **Sí:** `CAJERO` restringido a ventas propias, sin costo/margen.
- **Sí:** `FARMACEUTICO` y `ADMIN` acceso completo; `FARMACEUTICO` puede exportar.
- **No:** inventar costo cuando `precioCosto*` es `null`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Venta `MIXTO` + split FEFO inflar total | Agregar por `ventaId` para ventas; por `venta_items` para productos. |
| Costo incompleto | Mostrar `Sin dato`, no calcular margen inventado. |
| `ANULADA` con inventario revertido | No contar anuladas en ingresos; reporte separado. |
| Fechas sin zona horaria | Filtrar con timestamps; `fechaFin` inclusivo; documentar zona horaria del servidor. |
| XLSX library API cambia | Verificar docs Context7 al implementar. |

## Lo que **no** está en este spec

- FEL oficial, contabilidad, libros legales.
- Kardex inventario persistido.
- Reportes programados, correo, PDF nativo.
- Multi-sucursal.
- Predicción, dashboards avanzados.
