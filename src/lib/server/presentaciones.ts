import { randomUUID } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import type { InferSelectModel } from 'drizzle-orm'
import {
  presentacionesProducto,
  productos,
  tiposPresentacion,
  unidadesMedida,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type Presentacion = InferSelectModel<typeof presentacionesProducto>

export type EjecutorConsulta = Pick<typeof baseDatos, 'select'>

export type DatosPresentacion = {
  productoId: string
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: number
  precioCosto: number | null
  codigoBarras: string | null
  margenPorcentaje: number | null
  stockMinimo: number
  activo?: boolean
}

export async function verificarProductoExiste(
  ejecutor: EjecutorConsulta,
  id: string,
): Promise<void> {
  const [fila] = await ejecutor
    .select({ id: productos.id })
    .from(productos)
    .where(eq(productos.id, id))
    .limit(1)

  if (!fila) {
    throw new Error('El producto no existe.')
  }
}

export async function verificarTipoPresentacionActiva(
  ejecutor: EjecutorConsulta,
  id: string,
): Promise<void> {
  const [fila] = await ejecutor
    .select({ id: tiposPresentacion.id })
    .from(tiposPresentacion)
    .where(and(eq(tiposPresentacion.id, id), eq(tiposPresentacion.activo, true)))
    .limit(1)

  if (!fila) {
    throw new Error('El tipo de presentación no existe o no está activo.')
  }
}

export async function verificarUnidadMedidaActiva(
  ejecutor: EjecutorConsulta,
  id: string,
): Promise<void> {
  const [fila] = await ejecutor
    .select({ id: unidadesMedida.id })
    .from(unidadesMedida)
    .where(and(eq(unidadesMedida.id, id), eq(unidadesMedida.activo, true)))
    .limit(1)

  if (!fila) {
    throw new Error('La unidad de medida no existe o no está activa.')
  }
}

export async function verificarCodigoBarrasDuplicado(
  ejecutor: EjecutorConsulta,
  codigo: string,
  idExcluido?: string,
): Promise<void> {
  const [existente] = await ejecutor
    .select({ id: presentacionesProducto.id })
    .from(presentacionesProducto)
    .where(
      and(
        eq(presentacionesProducto.activo, true),
        sql`lower(${presentacionesProducto.codigoBarras}) = lower(${codigo})`,
      ),
    )
    .limit(1)

  if (existente && existente.id !== idExcluido) {
    throw new Error('Ya existe una presentación activa con ese código de barras.')
  }
}

export function validarDatosComunes(datos: DatosPresentacion, idExcluido?: string): void {
  if (datos.precioVenta <= 0) {
    throw new Error('El precio de venta debe ser mayor que 0.')
  }

  if (datos.precioCosto !== null && datos.precioCosto < 0) {
    throw new Error('El precio de costo debe ser mayor o igual a 0.')
  }

  if (datos.margenPorcentaje !== null && datos.margenPorcentaje < -100) {
    throw new Error('El margen porcentual debe ser mayor o igual a -100.')
  }

  if (!Number.isInteger(datos.stockMinimo) || datos.stockMinimo < 0) {
    throw new Error('El stock mínimo debe ser un entero mayor o igual a 0.')
  }

  if (datos.codigoBarras !== null) {
    if (datos.codigoBarras.length > 50) {
      throw new Error('El código de barras debe tener máximo 50 caracteres.')
    }
  }
}

async function validarReferencias(
  datos: DatosPresentacion,
  idExcluido?: string,
): Promise<void> {
  if (datos.codigoBarras !== null) {
    await verificarCodigoBarrasDuplicado(baseDatos, datos.codigoBarras, idExcluido)
  }

  await verificarTipoPresentacionActiva(baseDatos, datos.tipoPresentacionId)
  await verificarUnidadMedidaActiva(baseDatos, datos.unidadMedidaId)
}

export async function crearPresentacion(
  datos: DatosPresentacion,
): Promise<Presentacion> {
  validarDatosComunes(datos)

  await verificarProductoExiste(baseDatos, datos.productoId)
  await validarReferencias(datos)

  const ahora = new Date()
  const [fila] = await baseDatos
    .insert(presentacionesProducto)
    .values({
      id: randomUUID(),
      productoId: datos.productoId,
      tipoPresentacionId: datos.tipoPresentacionId,
      unidadMedidaId: datos.unidadMedidaId,
      precioVenta: datos.precioVenta,
      precioCosto: datos.precioCosto,
      codigoBarras: datos.codigoBarras,
      margenPorcentaje: datos.margenPorcentaje,
      stockMinimo: datos.stockMinimo,
      activo: datos.activo ?? true,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .returning()

  if (!fila) {
    throw new Error('No se pudo crear la presentación.')
  }

  return fila
}

export async function actualizarPresentacion(
  id: string,
  datos: DatosPresentacion,
): Promise<Presentacion> {
  const [presentacionActual] = await baseDatos
    .select()
    .from(presentacionesProducto)
    .where(eq(presentacionesProducto.id, id))
    .limit(1)

  if (!presentacionActual) {
    throw new Error('La presentación no existe.')
  }

  validarDatosComunes(datos, id)

  await validarReferencias(datos, id)

  const [fila] = await baseDatos
    .update(presentacionesProducto)
    .set({
      productoId: datos.productoId,
      tipoPresentacionId: datos.tipoPresentacionId,
      unidadMedidaId: datos.unidadMedidaId,
      precioVenta: datos.precioVenta,
      precioCosto: datos.precioCosto,
      codigoBarras: datos.codigoBarras,
      margenPorcentaje: datos.margenPorcentaje,
      stockMinimo: datos.stockMinimo,
      activo: datos.activo ?? presentacionActual.activo,
      updatedAt: new Date(),
    })
    .where(eq(presentacionesProducto.id, id))
    .returning()

  if (!fila) {
    throw new Error('La presentación no existe.')
  }

  return fila
}

export async function alternarPresentacion(
  id: string,
  activo?: boolean,
): Promise<Presentacion> {
  const [presentacionActual] = await baseDatos
    .select()
    .from(presentacionesProducto)
    .where(eq(presentacionesProducto.id, id))
    .limit(1)

  if (!presentacionActual) {
    throw new Error('La presentación no existe.')
  }

  const nuevoEstado = activo ?? !presentacionActual.activo

  const [fila] = await baseDatos
    .update(presentacionesProducto)
    .set({ activo: nuevoEstado, updatedAt: new Date() })
    .where(eq(presentacionesProducto.id, id))
    .returning()

  if (!fila) {
    throw new Error('La presentación no existe.')
  }

  return fila
}

export async function obtenerPresentaciones(
  productoId: string,
): Promise<Presentacion[]> {
  return baseDatos
    .select()
    .from(presentacionesProducto)
    .where(eq(presentacionesProducto.productoId, productoId))
    .orderBy(asc(presentacionesProducto.id))
}
