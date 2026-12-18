# SPEC 04 — Inventario y lotes (FEFO)

> **Estado:** Aprobado
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-11
> **Objetivo:** Controlar lotes y existencias por presentación con asignación FEFO, alertas de stock y vencimiento, y correcciones de inventario.

## Alcance

**Incluye:**

- Gestión de lotes (`lotes`): número, producto, fecha de recepción, fecha de vencimiento, cantidad original, `cantidadDisponible`, `precioCostoUnitario`, `estado`, `activo`.
- Gestión de inventario (`inventarios`): registros por `presentacionId` + `loteId`, `cantidad`, `stockMinimo`, `precioCosto`, `ubicacion`, `ordenFefo`, `activo`.
- Creación de entrada de inventario: crear lote + inventario para una o varias presentaciones del producto.
- Ajustes de inventario en una presentación + lote: aumento o disminución. El motivo se pide solo en disminuciones (mermas). Cada ajuste se registra en `ajustes_inventario` (usuario, cantidades antes/después, motivo, fecha) y actualiza `inventarios.cantidad` y `lotes.cantidadDisponible` de forma coherente en la misma transacción.
- Historial de ajustes visible en el detalle del lote y en una vista global en `/inventario` (solo lectura).
- Cálculo de stock disponible total por producto y por presentación, excluyendo lotes `VENCIDO`, `DAÑADO`, `RETIRADO`, `VENDIDO` y `activo=false`, y excluyendo `productos.esServicio`.
- Orden FEFO: `fechaVencimiento ASC`, luego `fechaRecepcion ASC`, luego `createdAt ASC`; `ordenFefo` como desempate explícito si se necesita.
- Función `obtenerLotesFEFO(productoId, presentacionId, cantidad)` que devuelve asignaciones por lote/inventario.
- Función `consumirFEFO(...)` interna preparada para SPEC 05; en este spec se valida con prueba manual sin conectar a venta.
- Estados `EstadoLote`: `DISPONIBLE`, `RESERVADO`, `VENDIDO`, `VENCIDO`, `DAÑADO`, `RETIRADO`.
- Marcar `VENDIDO` cuando `lotes.cantidadDisponible = 0`; marcar `VENCIDO` para alertas/vista cuando `fechaVencimiento < ahora`, sin destruir historial.
- Alertas: productos bajo `stockMinimo`; lotes con `cantidadDisponible > 0` que vencen dentro de 30 días; lotes vencidos con `cantidadDisponible > 0`; lotes `DAÑADO` o `RETIRADO`.
- Pantalla `(app)/inventario`, `(app)/inventario/lotes`, `(app)/inventario/alertas`, `(app)/inventario/[id]`.
- Filtros por producto, presentación, lote, estado, activo, fechas, próximos a vencer, bajo stock; búsqueda por nombre de producto, código, lote, código de barras.
- Permisos: todos leen; `ADMIN` y `FARMACEUTICO` pueden modificar; `CAJERO` no puede ajustar inventario.
- Transiciones, contadores animados y tabla responsiva.

**Fuera de alcance (para specs posteriores):**

- Consumo automático FEFO al vender (SPEC 05).
- Reposición por anulación de venta (SPEC 05 / SPEC 06).
- Reportes avanzados de inventario, rotación, rentabilidad (SPEC 07).
- Compras a proveedor y facturas de entrada.
- Recepción por múltiples ubicaciones o almacenes.
- Estados `RESERVADO` en flujo real; el enum existe pero no se usa salvo reserva futura.
- Conversión entre unidades (`UNIDAD`, `PESO`, `VOLUMEN`).
- Trazabilidad por serial o número de serie.
- Inventario físico con impresión de hoja de conteo, si no se agrega explícitamente.

## Modelo de datos

Se reutilizan `lotes`, `inventarios`, `productos`, `presentaciones_producto` y se agrega la tabla de trazabilidad `ajustes_inventario` (script manual `sql/16-ajustes-inventario.sql`).

```ts
// lotes
{
  id, numero, productoId,
  fechaRecepcion, fechaVencimiento,
  cantidad, cantidadDisponible,
  precioCostoUnitario?, estado, activo,
  createdAt, updatedAt,
}

// inventarios
{
  id, presentacionId, loteId,
  cantidad, stockMinimo, precioCosto?,
  ubicacion?, ordenFefo, activo,
  createdAt, updatedAt,
}

// ajustes_inventario
{
  id, inventarioId, loteId, usuarioId,
  cantidadAnterior, cantidadNueva,
  motivo?, createdAt,
}
```

Convenciones:

- `lotes.cantidadDisponible` refleja el total restante del lote en unidad mínima del producto.
- `inventarios.cantidad` refleja existencias asignadas a una presentación dentro del lote.
- En operaciones de este spec, al crear un lote para una presentación, `lotes.cantidadDisponible` y `inventarios.cantidad` se incrementan por la misma cantidad inicial si no hay otras presentaciones; si el lote se reparte entre varias presentaciones, `lotes.cantidadDisponible` es la suma de `inventarios.cantidad` activos del lote.
- `cantidad` original en `lotes` nunca disminuye con consumo; disminuye solo con ajustes negativos autorizados; `cantidadDisponible` es el saldo actual.
- `fechaVencimiento` es obligatoria; `fechaRecepcion` por defecto `now()`.
- Validación: `numero` obligatorio; `cantidad`, `cantidadDisponible`, `stockMinimo`, `ordenFefo` enteros `>= 0`; `cantidadDisponible <= cantidad`; `cantidadDisponible` no puede ser negativo; `precioCostoUnitario`, si se envía, `>= 0`.
- `productos.esServicio = true` no admite lotes ni inventario; la app rechaza la acción.
- `fechaVencimiento` debe ser posterior a `fechaRecepcion` para lotes nuevos.
- No se permite `cantidadDisponible > 0` en lotes `VENCIDO`, `DAÑADO`, `RETIRADO` para asignación FEFO; puede quedar registrado pero excluido. (Se permite inventario remanente pero no salida.)
- Un lote `DISPONIBLE` con `cantidadDisponible = 0` puede mostrarse agotado; si total consumed, `VENDIDO`.

Shape de asignación FEFO:

```ts
type AsignacionFEFO = {
  loteId: string;
  inventarioId: string;
  productoId: string;
  presentacionId: string;
  numeroLote: string;
  fechaVencimiento: Date;
  cantidad: number; // unidades a tomar de este lote
};
```

## Archivos afectados

- `src/routes/(app)/inventario/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/inventario/[id]/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/inventario/lotes/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/inventario/alertas/+page.svelte`, `+page.server.ts`.
- `src/lib/server/inventario.ts`, `src/lib/server/lotes.ts`, `src/lib/server/fefo.ts`, `src/lib/server/alertas.ts`.
- `src/lib/validacion/inventario.ts`.
- `src/lib/components/LoteForm.svelte`, `InventarioTable.svelte`, `AlertaCard.svelte`, `StockBadge.svelte`, `AjusteInventarioModal.svelte`, `EntradaInventarioModal.svelte`.
- `src/schema.ts` (tabla `ajustes_inventario`).
- `sql/16-ajustes-inventario.sql` (creación manual de tabla e índices).
- `src/lib/config/navegacion.ts` (activar entrada "Inventario" y "Alertas").

## Plan de implementación

1. Crear `src/lib/server/lotes.ts` con CRUD de lotes y validaciones; crear `src/lib/server/inventario.ts` con lecturas y ajustes. Verificación: listar lotes e inventario reales.
2. Crear `src/lib/server/fefo.ts` con `obtenerLotesFEFO`, `consumirFEFO`, `reponerFEFO`; `consumirFEFO` actualiza `inventarios.cantidad`, `lotes.cantidadDisponible`, `estado`. Verificación: con dos lotes con distintas fechas, `obtenerLotesFEFO` elige primero el que vence antes.
3. Implementar listado `(app)/inventario` con stock por producto/presentación, filtros y búsqueda; stock bajo `stockMinimo` marcado. Verificación: el conteo de stock coincide con suma de inventario disponible.
4. Implementar `(app)/inventario/lotes` con listado y formulario `LoteForm`; `EntradaInventarioModal` crea lote + inventario. Verificación: crear lote con inventario aumenta stock.
5. Implementar `AjusteInventarioModal` con aumento/disminución; pedir motivo solo en disminución (merma) y normalizarlo a vacío en aumentos. Registrar cada ajuste en `ajustes_inventario` dentro de la misma transacción que actualiza `inventarios.cantidad` y `lotes.cantidadDisponible`; rechazar disminución mayor a disponible. Verificación: ajuste negativo requiere motivo, reduce stock sin negativos y crea registro; ajuste positivo no pide motivo y también crea registro.
6. Crear `sql/16-ajustes-inventario.sql` y reflejar la tabla en `src/schema.ts`; ejecutar el SQL manualmente en la base de datos. Verificación: la tabla e índices existen y el esquema Drizzle coincide.
7. Mostrar el historial de ajustes en el detalle del lote (`/inventario/[id]`) y en una vista global bajo `/inventario`, con enlace al lote; visible para todos los roles, solo lectura. Verificación: tras un ajuste, el registro aparece en ambas vistas.
8. Implementar `(app)/inventario/alertas` con stock bajo, vencen en 30 días, vencidos, dañados/retirados. Verificación: un lote con `fechaVencimiento` en 5 días aparece.
9. Marcar `VENDIDO` cuando `cantidadDisponible = 0`; marcar vista `VENCIDO` cuando `fechaVencimiento < now()`. Verificación: un lote vencido no entra en `obtenerLotesFEFO`.
10. Proteger mutaciones con `requerirPuedeModificar()`; lectura para todos los roles. Verificación: `CAJERO` no puede ajustar ni crear lotes.
11. Activar navegación. Verificación: `npm run check` pasa.

## Criterios de aceptación

- [ ] `/inventario`, `/inventario/lotes`, `/inventario/alertas`, `/inventario/[id]` funcionan.
- [ ] Se puede crear lote con número, producto, fechas, cantidades, costo, estado.
- [ ] Se puede crear inventario por presentación + lote con `cantidad`, `stockMinimo`, `ubicacion`, `ordenFefo`.
- [ ] FEFO elige el lote `DISPONIBLE` con `cantidadDisponible > 0`, `fechaVencimiento >= ahora`, que vence antes, y que tiene inventario para la presentación.
- [ ] FEFO excluye lotes vencidos, `VENDIDO`, `DAÑADO`, `RETIRADO`, `RESERVADO`, `activo=false`.
- [ ] FEFO reparte cantidad entre lotes cuando uno no tiene suficiente, en orden de vencimiento.
- [ ] `obtenerLotesFEFO` responde error o lista vacía cuando no hay existencias; no devuelve cantidades negativas.
- [ ] Ajuste positivo aumenta `inventarios.cantidad` y `lotes.cantidadDisponible` y no exige motivo.
- [ ] Ajuste negativo (merma) exige motivo, disminuye sin pasar de cero y rechaza disminuir más de lo disponible.
- [ ] Cada ajuste (aumento o merma) se guarda en `ajustes_inventario` con usuario, cantidad anterior/nueva, motivo (nulo en aumentos) y fecha, en la misma transacción del ajuste.
- [ ] El historial de ajustes se ve en el detalle del lote y en `/inventario` (vista global con enlace al lote), en solo lectura para todos los roles.
- [ ] Productos `esServicio` no admiten lotes ni inventario.
- [ ] Alerta de stock bajo se muestra cuando disponible total `< stockMinimo`.
- [ ] Alerta de vencimiento se muestra cuando `fechaVencimiento` está dentro de 30 días.
- [ ] Alerta de vencido se muestra cuando `fechaVencimiento < now()` y `cantidadDisponible > 0`.
- [ ] `CAJERO` solo lee; `ADMIN` y `FARMACEUTICO` pueden modificar.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** FEFO por `fechaVencimiento`, no FIFO por recepción.
- **Sí:** modelo `inventarios` por presentación + lote, fiel al esquema existente.
- **Sí:** se persiste el historial de ajustes en `ajustes_inventario` (aumentos y mermas) con usuario, cantidades antes/después, motivo y fecha; el motivo es obligatorio solo en disminuciones y se guarda como nulo en aumentos.
- **Sí:** el historial se muestra en el detalle del lote y en una vista global en `/inventario` (solo lectura).
- **Sí:** `VENCIDO` es vista/estado; no se borra lote ni se fuerza `cantidadDisponible=0` automáticamente salvo acción `marcarVencidos`.
- **No:** reservar stock (`RESERVADO`); queda fuera.
- **Sí:** no se permite inventario para `esServicio`.
- **Sí:** `cantidadDisponible` nunca es negativo; `cantidad` original no se reduce por ventas, solo por ajustes explícitos.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `lotes.cantidadDisponible` desalineado con `inventarios.cantidad` | Mantener actualizaciones en transacción; verificar reconciliación. |
| Datos históricos inconsistentes | Al leer, calcular disponible efectivo desde `inventarios`, no confiar ciegamente en `lotes`. |
| Vencido con stock | Excluir de FEFO y mostrar alerta; acción `marcarVencidos`. |
| `productos.esServicio` con lotes antiguos | No contarlos en disponible; mostrar advertencia. |

## Lo que **no** está en este spec

- Venta, POS, consumo por venta, anulación.
- Reportes avanzados, kardex obligatorio.
- Compras, proveedores, recepción documentada.
- Multi-almacén, multi-sucursal.
- Reserva de stock.
- Conversión de unidades.
