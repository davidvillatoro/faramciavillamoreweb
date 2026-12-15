# SPEC 06 — Ventas y comprobantes

> **Estado:** Aprobado
> **Depende de:** SPEC 05
> **Fecha:** 2026-12-11
> **Objetivo:** Consultar ventas, ver detalle, imprimir recibo, reimprimir y anular con reposición, con trazabilidad.

## Alcance

**Incluye:**

- Página `(app)/ventas` con historial de ventas.
- Filtros por fecha inicio / fecha fin, `numero`, cliente, usuario, `metodoPago`, `estado`, total mínimo / máximo.
- Búsqueda por número de venta, nombre de cliente, `nitReceptor`, `nombreReceptor`, producto, `loteId`.
- Orden por `fecha`, `numero`, `total`; paginación; estado vacío.
- Vista detalle `(app)/ventas/[id]` con:
  - `numero`, `fecha`, `usuario`, `cliente`, `metodoPago`, `estado`.
  - `subtotal`, `descuento`, `impuesto`, `total`, `efectivoRecibido`, `cambio`.
  - `nitReceptor`, `nombreReceptor`, `direccionReceptor`.
  - Ítems con producto, presentación, cantidad, `precioUnit`, `descuento`, `subtotal`, `loteId`, `cantidadUnidades`.
  - Pagos (`pagos`) por método y monto.
  - Campos FEL de la venta (`felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado`, `nitReceptor`, `nombreReceptor`, `direccionReceptor`) mostrados si existen; sin inventar.
- Recibo imprimible `(app)/ventas/[id]/recibo`, apto para impresora térmica / papel 80mm y papel A4.
- CSS `@media print`; botón Imprimir; ocultar controles; recibo con encabezado emisor VillaMore, logo, datos de venta, ítems, totales, pagos, cambio, pie.
- Reimprimir recibo; descargar PDF vía "imprimir → guardar como PDF" del navegador. No se integra librería PDF.
- Reimpresión registrada en log interno `reimpresiones`? **Decisión concreta:** no se crea tabla; se permite reimprimir sin cambiar la venta.
- Reemisión de recibo idéntico; no se re-imprime con datos mutados.
- Anulación desde detalle, con confirmación, motivo opcional en `notas` (si `notas` está libre) o motivo solo en confirmación UI si no se persiste; **decisión concreta:** no agregar columna `motivoAnulacion`; la anulación no altera `subtotal`, `total`, `pagos`.
- Anulación reutiliza `anularVenta(ventaId)` de SPEC 05; reposición FEFO/inventario ocurre en la misma transacción.
- Ventas `ANULADA` se muestran con estilo claro, recibo con marca de agua "ANULADA", no se re-anulan.
- Datos emisor del recibo: nombre `Farmacia VillaMore`, nombre comercial `VillaMore`, dirección, NIT, logo `/logo/villamore.jpeg`, si `configuracion_fel` tiene datos `activo`, usar `nitEmpresa`, `nombreEmpresa`, `nombreComercial`, `direccion`, `municipio`, `departamento`, `serieFactura`; si no, usar datos locales concretos de la app sin inventar certificación FEL.
- Correlativo de recibo: `ventas.numero`.
- Recibo incluye `serieFactura` solo si `configuracion_fel.serieFactura` existe; no marca FEL certificado si `felUuid` está vacío.
- Permisos: `CAJERO`, `FARMACEUTICO`, `ADMIN` pueden ver ventas propias; `ADMIN` puede ver todas; `FARMACEUTICO` puede ver todas. **Decisión concreta:** `CAJERO` puede ver historial completo pero no anular; `ADMIN` y `FARMACEUTICO` pueden anular. (Simplifica SPEC 05 sin conflicto.)
- Accesibilidad y animaciones; `prefers-reduced-motion`.

**Fuera de alcance (para specs posteriores):**

- Reportes agregados, cierres de caja, exportación (SPEC 07).
- FEL real, XML certificado, PAC, `felXml`, `felUuid` generado (SPEC 09).
- Notas de crédito, devoluciones parciales, reversa de pagos en pasarela.
- Facturación electrónica legal automática.
- Envío de recibo por email o WhatsApp.
- Edición de venta; solo anulación total.
- Registro persistido de reimpresiones.
- Auditoría avanzada por campo.

## Modelo de datos

No se crean tablas; se reutilizan `ventas`, `venta_items`, `pagos`, `clientes`, `usuarios`, `presentaciones_producto`, `tipos_presentacion`, `unidades_medida`, `productos`, `lotes`, `configuracion_fel`. Esta feature **no introduce cambios obligatorios de esquema**.

Shape de recibo:

```ts
type Recibo = {
  emisor: {
    nombre: string;
    nombreComercial?: string;
    nit?: string;
    direccion?: string;
    logoUrl: string; // /logo/villamore.jpeg
  };
  venta: {
    id: string;
    numero: number;
    fecha: Date;
    estado: string;
    metodoPago: string;
    subtotal: number;
    descuento: number;
    impuesto: number;
    total: number;
    efectivoRecibido?: number;
    cambio?: number;
    usuario?: string;
    cliente?: string;
    nitReceptor?: string;
    nombreReceptor?: string;
    direccionReceptor?: string;
    felUuid?: string;
    felNumeroAutorizacion?: string;
    felFechaCertificacion?: Date;
    felEstado?: string;
  };
  items: {
    producto: string;
    presentacion?: string;
    unidad?: string;
    cantidad: number;
    precioUnit: number;
    descuento: number;
    subtotal: number;
    loteId?: string;
    numeroLote?: string;
  }[];
  pagos: { metodoPago: string; monto: number }[];
};
```

Si se reparte un ítem por varios lotes, el recibo puede mostrar una línea por `venta_items` o agrupar por presentación + precioUnit + descuento; **decisión concreta:** mostrar una línea por registro `venta_items`, mostrando `numeroLote` si existe.

## Archivos afectados

- `src/routes/(app)/ventas/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/ventas/[id]/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/ventas/[id]/recibo/+page.svelte`, `+page.server.ts`.
- `src/lib/server/ventas.ts` (listar, detalle, recibo; reutiliza `anularVenta`).
- `src/lib/server/recibos.ts`.
- `src/lib/components/Recibo.svelte`, `VentaFiltros.svelte`, `VentaTable.svelte`, `AnularModal.svelte`, `PagosLista.svelte`.
- `static/print/recibo.css` o estilos `@media print` en componente.
- `src/lib/config/navegacion.ts` (activar entrada "Ventas").

## Plan de implementación

1. Crear `src/lib/server/recibos.ts` `obtenerRecibo(ventaId)`, con emisor desde `configuracion_fel` + fallback VillaMore, ítems con producto/presentación/unidad/lote, pagos. Verificación: recibo de una venta SPEC 05 contiene datos reales.
2. Implementar `(app)/ventas` con filtros, búsqueda, orden, paginación. Verificación: filtrar por método `EFECTIVO`, estado `COMPLETADA`, fechas reduce resultados.
3. Implementar `(app)/ventas/[id]` con detalle, pagos, ítems, FEL, acceso a recibo. Verificación: abrir venta muestra total e ítems correctos.
4. Implementar `(app)/ventas/[id]/recibo` con `Recibo.svelte`; botón Imprimir; `@media print`; formato 80mm; opción A4. Verificación: imprimir vista no muestra controles; total coincide con venta.
5. Implementar reimprimir; no mutar venta. Verificación: reimprimir no cambia `updatedAt`.
6. Implementar anulación con confirmación; llama `anularVenta`; responde error si ya `ANULADA`. Verificación: anular venta revierte inventario y muestra `ANULADA`.
7. Implementar recibo `ANULADA` con marca de agua; no permitir re-anular. Verificación: recibo anulado muestra estado.
8. Proteger permisos server-side. Verificación: `CAJERO` puede ver y reimprimir pero no anular.
9. Activar navegación. Verificación: `npm run check` pasa.

## Criterios de aceptación

- [ ] `/ventas`, `/ventas/[id]`, `/ventas/[id]/recibo` funcionan.
- [ ] Filtros por fecha, `numero`, cliente, usuario, `metodoPago`, `estado`, total; búsqueda por producto, lote, receptor.
- [ ] Recibo muestra emisor VillaMore, logo, número, fecha, usuario, cliente/receptor, método, pagos, ítems, `subtotal`, `descuento`, `impuesto`, `total`, `efectivoRecibido`, `cambio`.
- [ ] Recibo muestra cada `venta_items`, incluyendo `loteId`/número de lote si existe y `cantidadUnidades` si aplica.
- [ ] Recibo `MIXTO` muestra breakdown `pagos`; `EFECTIVO` muestra recibido y cambio; `TARJETA`/`TRANSFERENCIA` no inventan recibido.
- [ ] Recibo `ANULADA` muestra marca clara de anulación.
- [ ] Botón Imprimir llama `window.print()`; `@media print` oculta botones, sidebar, topbar.
- [ ] Descarga PDF es posible con imprimir → guardar como PDF; no se exige librería PDF.
- [ ] Reimprimir no muta la venta.
- [ ] Anular requiere confirmación; llama `anularVenta`; restaura inventario como SPEC 05.
- [ ] Anular venta `ANULADA` responde error.
- [ ] FEL se muestra si `felUuid` / `felNumeroAutorizacion` / `felFechaCertificacion` / `felEstado` existen; no se inventa certificación.
- [ ] `CAJERO` puede ver/reimprimir; no puede anular.
- [ ] `ADMIN`, `FARMACEUTICO` pueden anular.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** recibo imprimible HTML + `@media print`, PDF vía navegador.
- **No:** librería PDF server-side en este spec.
- **No:** tabla `reimpresiones`.
- **No:** tabla `motivoAnulacion`; confirmación en UI sin cambio de esquema.
- **Sí:** no hay edición; anulación total con reposición.
- **Sí:** `pagos` se muestra para `MIXTO` y métodos simples.
- **Sí:** `recibo` no altera `updatedAt`.
- **Sí:** `CAJERO`, `FARMACEUTICO`, `ADMIN` pueden ver; `ADMIN`, `FARMACEUTICO` pueden anular.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `configuracion_fel` incompleta | Fallback a datos básicos VillaMore; no marcar FEL certificado. |
| Venta `MIXTO` sin `pagos` por datos antiguos | Mostrar `metodoPago` y total; si `pagos` vacío, no inventar breakdown. |
| `loteId` con lote eliminado o `set null` | Mostrar `loteId` si existe; no romper recibo. |
| Impresión térmica 80mm con tablas | CSS simple, columnas compactas, sin scroll. |
| Anulación de venta ya reemitida | No aplicar en FEL real aquí; SPEC 09 decide. |

## Lo que **no** está en este spec

- FEL real, XML, PAC, certificación, contingencia FEL.
- Notas de crédito, devoluciones parciales.
- Reportes, exportación, cierres.
- Envío por correo, WhatsApp, nube.
- Edición de venta.
- Registro de reimpresiones.
