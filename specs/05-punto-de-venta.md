# SPEC 05 — Punto de venta (POS) y cobro

> **Estado:** Aprobado
> **Depende de:** SPEC 03, SPEC 04
> **Fecha:** 2026-12-11
> **Objetivo:** Registrar ventas desde el punto de venta, cobrar por varios métodos, descontar inventario FEFO y permitir anular con reposición.

## Alcance

**Incluye:**

- Pantalla `(app)/pos`, moderna, rápida y responsiva.
- Búsqueda de productos por nombre, `codigo`, `codigoBarras`, categoría y laboratorio.
- Selector de presentación por producto; solo presentaciones `activo` de productos `activo`.
- Carrito: agregar, aumentar, disminuir, remover, vaciar; editar `cantidad`, `precioUnit`, `descuento` por ítem.
- Regla `requiereReceta` y `controlEspecial`: se registra la venta con banderas pero no se valida receta clínica; no se bloquea por estos campos. (Se muestra advertencia visual.)
- Cliente opcional desde `clientes`; consumidor final si no hay cliente.
- Datos receptor opcionales en la venta: `nitReceptor`, `nombreReceptor`, `direccionReceptor`.
- Totales: `subtotal`, `descuento`, `impuesto` (0 si no aplica), `total`.
- Descuentos por ítem y descuento global; ningún total ni subtotal negativo.
- Métodos de pago: `EFECTIVO`, `TARJETA`, `TRANSFERENCIA`, `MIXTO`.
- Pago `EFECTIVO`: `efectivoRecibido`, `cambio = efectivoRecibido - total`, exige `efectivoRecibido >= total`.
- Pago `TARJETA` o `TRANSFERENCIA`: `efectivoRecibido=null`, `cambio=null`, `metodoPago` correspondiente, no se exige monto recibido.
- Pago `MIXTO`: lista `pagos` con `{ metodoPago, monto }` donde `metodoPago ∈ { EFECTIVO, TARJETA, TRANSFERENCIA }`; `monto > 0`; suma de `pagos = total`; `metodoPago=MIXTO` en `ventas`.
  - `pagoEfectivo = sum(monto where metodoPago=EFECTIVO)`.
  - `efectivoRecibido`, si hay pago en efectivo, es el efectivo entregado por el cliente; exige `efectivoRecibido >= pagoEfectivo`; `cambio = efectivoRecibido - pagoEfectivo`.
  - Si `pagoEfectivo = 0`, `efectivoRecibido=null`, `cambio=null`.
- `MetodoPago.CREDITO` existe en el enum pero **no se ofrece** en este spec.
- Registro transaccional de `ventas`, `venta_items`, `pagos`, y actualización de `inventarios`, `lotes`.
- `venta_items`: `id`, `cantidad`, `precioUnit`, `descuento`, `subtotal`, `presentacionId`, `ventaId`, `loteId`, `cantidadUnidades`.
- Consumo FEFO:
  - Para cada ítem con producto no `esServicio`, bloquear filas `inventarios` candidatas `FOR UPDATE`.
  - Candidatas: `activo`, `cantidad > 0`, lote `activo`, lote `estado='DISPONIBLE'`, lote `cantidadDisponible > 0`, `fechaVencimiento >= now()`, misma `presentacionId`, orden FEFO (`fechaVencimiento ASC`, `fechaRecepcion ASC`, `ordenFefo ASC`, `createdAt ASC`).
  - `cantidadUnidades` por registro: unidades mínimas consumidas del lote para esa presentación; si no aplica, `cantidadUnidades = cantidad`.
  - Si un ítem se reparte por varios lotes, se crean varias filas `venta_items` con misma presentación, `cantidad`, `precioUnit`, `descuento`, `subtotal`, `loteId`, `cantidadUnidades` proporcional según la asignación FEFO. El `subtotal` del ítem original se reparte sin alterar el total.
  - Verificar disponibilidad **dentro** de la transacción antes de restar; si no alcanza, `ROLLBACK` con error claro por producto/presentación.
  - Restar `inventarios.cantidad` por asignación; restar `lotes.cantidadDisponible` por lote; si `lotes.cantidadDisponible = 0`, `estado='VENDIDO'`.
- Productos `esServicio`: no se exige inventario, no se toca `inventarios` ni `lotes`, `venta_items.loteId=null`, `cantidadUnidades=cantidad`.
- Número de venta `ventas.numero` asignado por `ventas_numero_seq`; no se rellena manualmente.
- `usuarioId` = `locals.usuario.id`; `ventas.estado='COMPLETADA'`; `fecha=now()`; `createdAt`, `updatedAt`.
- Anulación:
  - `anularVenta(ventaId)` sobre venta `COMPLETADA`; no re-anular `ANULADA`.
  - Marcar `ventas.estado='ANULADA'`, `updatedAt=now()`.
  - Revertir `inventarios.cantidad`, `lotes.cantidadDisponible`, `lote.estado` para ítems con `loteId`, usando `venta_items.cantidadUnidades`; si no hay `cantidadUnidades`, revertir `cantidad` asignada por ítem.
  - `lote.estado` restaura `VENDIDO→DISPONIBLE` si `cantidadDisponible > 0`; si lote está vencido, marcar `VENCIDO`; si `DAÑADO` o `RETIRADO`, no restaurar disponible. (Para flujo normal, restaurar a `DISPONIBLE`.)
  - No revertir `esServicio`.
  - Transacción única; rollback completo si algo falla.
- Permisos:
  - `CAJERO`, `FARMACEUTICO`, `ADMIN` pueden crear ventas.
  - `CAJERO`, `FARMACEUTICO`, `ADMIN` pueden ver historial (SPEC 06); anulación requiere `ADMIN` o `FARMACEUTICO`.
  - `CAJERO` no puede modificar catálogos, inventario ni precios base, pero sí `precioUnit` de venta? **No.** `precioUnit` inicial se toma de `presentaciones_producto.precioVenta`. Permitir ajuste solo `ADMIN` o `FARMACEUTICO`. Para `CAJERO`, `precioUnit` es de solo lectura. `descuento` permitido si el rol puede descontar; concreto: `ADMIN` y `FARMACEUTICO` permitidos; `CAJERO` no aplica descuentos.
- Feedback UI: totales animados, shake en errores, toast de venta registrada con número, acceso rápido a recibo SPEC 06.
- Transiciones `prefers-reduced-motion`.

**Fuera de alcance (para specs posteriores):**

- Recibo imprimible / PDF (SPEC 06).
- Historial de ventas completo (SPEC 06).
- Reportes y cierres (SPEC 07).
- FEL real y PAC (SPEC 09); esta spec solo deja campos FEL sin llenar.
- Pagos con `CREDITO`, ventas a crédito, fiados.
- Devoluciones parciales; solo anulación total de venta `COMPLETADA`.
- Recetas clínicas validadas, control especial legal.
- Multi-caja, multi-sucursal, turnos de caja separados.
- Promociones automáticas.
- Cajón monedero / hardware ticket.

## Modelo de datos

Se reutilizan `ventas`, `venta_items`, `inventarios`, `lotes`, `clientes`, `usuarios`, `presentaciones_producto`. Se agrega una tabla `pagos`.

```ts
export const pagos = pgTable("pagos", {
  id: text("id").primaryKey(),
  ventaId: text("ventaId")
    .notNull()
    .references(() => ventas.id, { onUpdate: "cascade", onDelete: "cascade" }),
  metodoPago: metodoPagoEnum("metodoPago").notNull(),
  monto: doublePrecision("monto").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});
```

App nunca inserta `metodoPago='MIXTO'` en `pagos`. `monto > 0`. Para `ventas.metodoPago != 'MIXTO'`, también se puede persistir una fila `pagos` con el total; **decisión concreta:** persistir `pagos` siempre.
- `EFECTIVO`: una fila `pagos` `{metodoPago:'EFECTIVO', monto: total}`.
- `TARJETA`: una fila `pagos` `{metodoPago:'TARJETA', monto: total}`.
- `TRANSFERENCIA`: una fila `pagos` `{metodoPago:'TRANSFERENCIA', monto: total}`.
- `MIXTO`: varias filas `pagos`, suma `total`.
`efectivoRecibido` en `ventas` registra efectivo entregado; `cambio` registra vuelto.

Shape de entrada:

```ts
type PagoMixto = { metodoPago: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA"; monto: number };

type CrearVentaInput = {
  clienteId?: string;
  nitReceptor?: string;
  nombreReceptor?: string;
  direccionReceptor?: string;
  descuento: number; // descuento global adicional
  metodoPago: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA" | "MIXTO";
  efectivoRecibido?: number;
  pagos?: PagoMixto[]; // requerido si metodoPago='MIXTO'
  items: {
    presentacionId: string;
    cantidad: number; // entero > 0
    precioUnit?: number; // si rol permite; default precioVenta
    descuento?: number; // descuento por ítem >= 0
  }[];
};
```

Validación numérica: rechazar `NaN`, `Infinity`, negativos; `cantidad` entero `> 0`; `subtotal ítem = max(0, cantidad * precioUnit - descuento ítem)`; `total = max(0, subtotal global - descuento global)`. `descuento total no puede superar subtotal`. `precioUnit` debe ser `>= 0`, normalmente `> 0`.

## Archivos afectados

- `src/schema.ts` (agregar `pagos`; no alterar `ventas`/`venta_items`).
- `src/routes/(app)/pos/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/ventas/[id]/recibo/+page.svelte`, `+page.server.ts`. (SPEC 06 expande recibo.)
- `src/lib/server/ventas.ts` (`crearVenta`, `anularVenta`, `obtenerVenta`, `listarVentas` base).
- `src/lib/server/pos.ts` (búsqueda, totales, armado de carrito).
- `src/lib/server/fefo.ts` (reutiliza SPEC 04).
- `src/lib/validacion/venta.ts`.
- `src/lib/components/pos/Carrito.svelte`, `ProductoPOS.svelte`, `CobroModal.svelte`, `PagoMixtoForm.svelte`, `ClientePicker.svelte`, `ReciboPreview.svelte`, `PowerSearch.svelte`.
- `src/lib/config/navegacion.ts` (activar "POS").

## Plan de implementación

1. Agregar tabla `pagos` a `src/schema.ts` y migración/push. Verificación: tabla existe; `npm run check` pasa.
2. Crear `src/lib/server/pos.ts` `buscarProductosPOS`, `obtenerPresentaciones`, `obtenerPrecio`. Verificación: buscar por `codigoBarras` encuentra producto.
3. Crear componentes `ProductoPOS`, `Carrito`, `CobroModal`. Estado local del carrito con Svelte 5 runes. Verificación: agregar, sumar, restar, remover, vaciar recalcula totales.
4. Implementar selección de presentación, cantidad, descuento por ítem y precio editable según rol. Verificación: `CAJERO` no puede editar precio; `ADMIN` sí.
5. Implementar cliente opcional y datos receptor. Verificación: crear venta con cliente persiste `clienteId`.
6. Implementar `crearVenta` transaccional base sin inventario, insertando `ventas`, `venta_items`, `pagos`, totales, usuario, metodoPago, efectivo/cambio. Verificación: venta `esServicio` registra sin tocar inventario.
7. Integrar FEFO para productos con inventario dentro de la misma transacción; reservar con `FOR UPDATE`; restar `inventarios`/`lotes`; crear `venta_items` por lote. Verificación: consumir dos lotes reparte y resta en orden FEFO; sin stock rechaza.
8. Implementar pagos `EFECTIVO`, `TARJETA`, `TRANSFERENCIA`, `MIXTO` con validaciones; calcular `cambio`. Verificación: efectivo sin recibido rechaza; mixto suma total; mixto efectivo calcula cambio.
9. Implementar `anularVenta` reversa transaccional + `pagos` conservados; `ventas.estado='ANULADA'`. Verificación: stock vuelve; no re-anular.
10. Proteger permisos por rol en servidor. Verificación: `CAJERO` puede vender pero no aplicar descuento ni editar precio.
11. Conectar acceso a recibo `/ventas/[id]/recibo`. Verificación: tras vender, abre recibo.

## Criterios de aceptación

- [ ] `/pos` lista y busca productos por nombre, código, código de barras, categoría y laboratorio.
- [ ] Productos `activo=false`, presentaciones `activo=false`, `esServicio`, `requiereReceta`, `controlEspecial`, categoría/laboratorio inactivos se manejan sin romper la búsqueda. `esServicio` sí puede venderse.
- [ ] Carrito calcula `subtotal`, `descuento`, `impuesto`, `total`, `cambio` correctamente.
- [ ] `cantidad` debe ser entero `> 0`; `precioUnit` `>= 0`; `descuento` `>= 0`; `total` `>= 0`.
- [ ] Venta `EFECTIVO` rechaza `efectivoRecibido < total`; `cambio = efectivoRecibido - total`.
- [ ] Venta `TARJETA`, `TRANSFERENCIA` no exige `efectivoRecibido`.
- [ ] Venta `MIXTO` rechaza pagos vacíos, montos `<= 0`, suma distinta a `total`; `metodoPago='MIXTO'`.
- [ ] `CREDITO` no se ofrece.
- [ ] Venta registra `usuarioId`, `clienteId` opcional, `nitReceptor`, `nombreReceptor`, `direccionReceptor`.
- [ ] `numero` asignado por `ventas_numero_seq`; `estado='COMPLETADA'`.
- [ ] Inventario no se toca para `esServicio`.
- [ ] FEFO consume el lote con `fechaVencimiento` más próxima entre `DISPONIBLE`, activo, con `cantidadDisponible`, `fechaVencimiento >= now()`.
- [ ] FEFO no consume lotes vencidos, `VENDIDO`, `DAÑADO`, `RETIRADO`, `RESERVADO`, `activo=false`.
- [ ] FEFO resta `inventarios.cantidad` y `lotes.cantidadDisponible`, marca `VENDIDO` al llegar a cero, y reparte entre lotes si hace falta.
- [ ] Venta con inventario insuficiente responde error claro y no deja cambios parciales (`ROLLBACK`).
- [ ] `venta_items` guarda `presentacionId`, `cantidad`, `precioUnit`, `descuento`, `subtotal`, `loteId`, `cantidadUnidades`.
- [ ] Anulación marca `ANULADA`, revierte inventario/lote `loteId`, conserva `pagos`, no re-anula.
- [ ] `CAJERO` puede crear ventas; `CAJERO` no puede aplicar descuentos ni editar `precioUnit`.
- [ ] `ADMIN` y `FARMACEUTICO` pueden crear ventas, aplicar descuentos, editar `precioUnit`, anular.
- [ ] UI es rápida, responsiva, animada, y respeta `prefers-reduced-motion`.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** `MIXTO` con tabla nueva `pagos`; no hay tabla en el esquema original.
- **Sí:** `pagos` también se persiste para pagos simples, uniforme.
- **No:** `CREDITO`; existe en enum pero queda fuera de POS en este spec.
- **Sí:** `MetodoPago` se guarda en `ventas.metodoPago`; breakdown en `pagos`.
- **Sí:** `venta_items` se reparte por lote para FEFO; `loteId` sigue existiendo por compatibilidad.
- **Sí:** `cantidadUnidades` se llena con unidades mínimas consumidas por registro.
- **No:** promociones, precios dinámicos, multi-moneda.
- **Sí:** `precioUnit` por defecto `presentaciones_producto.precioVenta`; solo `ADMIN`/`FARMACEUTICO` puede cambiar.
- **Sí:** `CAJERO` no aplica descuentos; `ADMIN`/`FARMACEUTICO` sí.
- **Sí:** anulación total, no devolución parcial.
- **No:** `RESERVADO`; no reservar stock antes del cobro.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Carrera por inventario concurrente | `SELECT ... FOR UPDATE` dentro de transacción; verificar dentro de transacción. |
| FEFO con inventario por presentación + lote | Filtrar por `presentacionId`, no solo producto. |
| Split de venta por lote altera subtotal | Repartir `subtotal` sin cambiar total; verificar suma. |
| Anulación de lote vencido | Restaurar `cantidad` pero no marcar `DISPONIBLE` si vencido. |
| `ventas_numero_seq` inexistente | Verificar secuencia en BD; crear si falta. |
| `CAJERO` ve controles editables | Bloquear server-side además de UI. |

## Lo que **no** está en este spec

- Recibo/PDF imprimible, reimpresión, historial detallado.
- Reportes, cierres de caja, cierre diario.
- FEL certificado, XML, PAC, `felUuid`, `felNumeroAutorizacion`.
- Pagos a crédito, devoluciones parciales, notas de crédito.
- Recetas clínicas, `requiereReceta`, `controlEspecial` como bloqueo legal.
- Escaneo con cámara; se busca por `codigoBarras`.
