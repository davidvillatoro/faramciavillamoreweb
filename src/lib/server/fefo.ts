import {
  and,
  asc,
  eq,
  gt,
  gte,
  sql,
} from 'drizzle-orm'
import { inventarios, lotes } from '../../schema.js'
import { baseDatos } from './db.js'
import { sincronizarCantidadesLote } from './inventario.js'

type Ejecutor = Pick<typeof baseDatos, 'select'>

export type AsignacionFEFO = {
  loteId: string
  inventarioId: string
  productoId: string
  presentacionId: string
  numeroLote: string
  fechaVencimiento: Date
  cantidad: number
}

type CandidatoFEFO = {
  loteId: string
  inventarioId: string
  productoId: string
  presentacionId: string
  numeroLote: string
  fechaVencimiento: Date
  fechaRecepcion: Date
  createdAt: Date
  ordenFefo: number
  cantidad: number
  cantidadDisponibleLote: number
}

function validarSolicitud(
  productoId: string,
  presentacionId: string,
  cantidad: number,
): void {
  if (typeof productoId !== 'string' || productoId.trim() === '') {
    throw new Error('El producto es obligatorio.')
  }

  if (typeof presentacionId !== 'string' || presentacionId.trim() === '') {
    throw new Error('La presentación es obligatoria.')
  }

  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new Error('La cantidad debe ser un entero mayor que 0.')
  }
}

async function obtenerAsignaciones(
  ejecutor: Ejecutor,
  productoId: string,
  presentacionId: string,
  cantidad: number,
): Promise<AsignacionFEFO[]> {
  const ahora = new Date()

  const candidatos: CandidatoFEFO[] = await ejecutor
    .select({
      loteId: lotes.id,
      inventarioId: inventarios.id,
      productoId: lotes.productoId,
      presentacionId: inventarios.presentacionId,
      numeroLote: lotes.numero,
      fechaVencimiento: lotes.fechaVencimiento,
      fechaRecepcion: lotes.fechaRecepcion,
      createdAt: lotes.createdAt,
      ordenFefo: inventarios.ordenFefo,
      cantidad: inventarios.cantidad,
      cantidadDisponibleLote: lotes.cantidadDisponible,
    })
    .from(inventarios)
    .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
    .where(
      and(
        eq(lotes.productoId, productoId),
        eq(inventarios.presentacionId, presentacionId),
        eq(inventarios.activo, true),
        eq(lotes.activo, true),
        eq(lotes.estado, 'DISPONIBLE'),
        gt(inventarios.cantidad, 0),
        gt(lotes.cantidadDisponible, 0),
        gte(lotes.fechaVencimiento, ahora),
      ),
    )
    .orderBy(
      asc(lotes.fechaVencimiento),
      asc(lotes.fechaRecepcion),
      asc(lotes.createdAt),
      asc(inventarios.ordenFefo),
    )

  const asignaciones: AsignacionFEFO[] = []
  let restante = cantidad

  for (const candidato of candidatos) {
    if (restante === 0) break

    const aTomar = Math.min(
      restante,
      candidato.cantidad,
      candidato.cantidadDisponibleLote,
    )

    if (aTomar <= 0) continue

    asignaciones.push({
      loteId: candidato.loteId,
      inventarioId: candidato.inventarioId,
      productoId: candidato.productoId,
      presentacionId: candidato.presentacionId,
      numeroLote: candidato.numeroLote,
      fechaVencimiento: candidato.fechaVencimiento,
      cantidad: aTomar,
    })

    restante -= aTomar
  }

  if (restante > 0) {
    throw new Error('No hay existencias suficientes para la cantidad solicitada.')
  }

  return asignaciones
}

export async function obtenerLotesFEFO(
  productoId: string,
  presentacionId: string,
  cantidad: number,
): Promise<AsignacionFEFO[]> {
  validarSolicitud(productoId, presentacionId, cantidad)
  return obtenerAsignaciones(baseDatos, productoId, presentacionId, cantidad)
}

export async function consumirFEFO(
  productoId: string,
  presentacionId: string,
  cantidad: number,
): Promise<AsignacionFEFO[]> {
  validarSolicitud(productoId, presentacionId, cantidad)

  return baseDatos.transaction(async (tx) => {
    const asignaciones = await obtenerAsignaciones(
      tx,
      productoId,
      presentacionId,
      cantidad,
    )

    for (const asignacion of asignaciones) {
      await tx
        .update(inventarios)
        .set({
          cantidad: sql`${inventarios.cantidad} - ${asignacion.cantidad}`,
          updatedAt: new Date(),
        })
        .where(eq(inventarios.id, asignacion.inventarioId))
    }

    const idsLotes = [...new Set(asignaciones.map((a) => a.loteId))]

    for (const loteId of idsLotes) {
      await sincronizarCantidadesLote(tx, loteId)

      const [lote] = await tx
        .select()
        .from(lotes)
        .where(eq(lotes.id, loteId))
        .limit(1)

      if (
        lote &&
        lote.cantidadDisponible === 0 &&
        lote.estado === 'DISPONIBLE'
      ) {
        await tx
          .update(lotes)
          .set({ estado: 'VENDIDO', updatedAt: new Date() })
          .where(eq(lotes.id, loteId))
      }
    }

    return asignaciones
  })
}

export async function reponerFEFO(
  asignaciones: AsignacionFEFO[],
): Promise<void> {
  if (!Array.isArray(asignaciones) || asignaciones.length === 0) {
    throw new Error('No hay asignaciones para reponer.')
  }

  for (const asignacion of asignaciones) {
    if (!Number.isInteger(asignacion.cantidad) || asignacion.cantidad <= 0) {
      throw new Error('Las cantidades a reponer deben ser enteros mayores que 0.')
    }
  }

  await baseDatos.transaction(async (tx) => {
    for (const asignacion of asignaciones) {
      await tx
        .update(inventarios)
        .set({
          cantidad: sql`${inventarios.cantidad} + ${asignacion.cantidad}`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(inventarios.id, asignacion.inventarioId),
            eq(inventarios.presentacionId, asignacion.presentacionId),
          ),
        )
    }

    const idsLotes = [...new Set(asignaciones.map((a) => a.loteId))]

    for (const loteId of idsLotes) {
      await sincronizarCantidadesLote(tx, loteId)

      const [lote] = await tx
        .select()
        .from(lotes)
        .where(eq(lotes.id, loteId))
        .limit(1)

      if (lote && lote.estado === 'VENDIDO' && lote.cantidadDisponible > 0) {
        const estado = lote.fechaVencimiento < new Date() ? 'VENCIDO' : 'DISPONIBLE'

        await tx
          .update(lotes)
          .set({ estado, updatedAt: new Date() })
          .where(eq(lotes.id, loteId))
      }
    }
  })
}
