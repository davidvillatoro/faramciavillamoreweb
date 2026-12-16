import { randomUUID } from 'node:crypto'
import {
  and,
  asc,
  countDistinct,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  lt,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import {
  clientes,
  inventarios,
  lotes,
  pagos,
  presentacionesProducto,
  productos,
  usuarios,
  ventaItems,
  ventas,
} from '../../schema.js'
import { baseDatos } from './db.js'
import { sincronizarCantidadesLote } from './inventario.js'
import { normalizarVenta, validarCrearVentaInput } from '#lib/validacion/venta.js'

export type VentaCreada = {
  id: string
  numero: number
  total: number
  cambio: number | null
  estado: 'COMPLETADA' | 'ANULADA' | 'PENDIENTE' | 'FACTURADA'
}

type PresentacionVenta = {
  presentacionId: string
  productoId: string
  precioVenta: number
  productoActivo: boolean
  presentacionActiva: boolean
  esServicio: boolean
  nombreProducto: string
}

type AsignacionInventario = {
  loteId: string
  inventarioId: string
  cantidad: number
}

type Tx = Parameters<Parameters<typeof baseDatos.transaction>[0]>[0]

async function obtenerPresentacionesVenta(ids: string[]): Promise<Map<string, PresentacionVenta>> {
  const filas = await baseDatos
    .select({
      presentacionId: presentacionesProducto.id,
      productoId: productos.id,
      precioVenta: presentacionesProducto.precioVenta,
      productoActivo: productos.activo,
      presentacionActiva: presentacionesProducto.activo,
      esServicio: productos.esServicio,
      nombreProducto: productos.nombre,
    })
    .from(presentacionesProducto)
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .where(inArray(presentacionesProducto.id, ids))

  return new Map(filas.map((fila) => [fila.presentacionId, fila]))
}

async function obtenerAsignacionesFEFO(
  tx: Tx,
  productoId: string,
  presentacionId: string,
  cantidad: number,
  nombreProducto: string,
): Promise<AsignacionInventario[]> {
  const ahora = new Date()

  const candidatos = await tx
    .select({
      loteId: lotes.id,
      inventarioId: inventarios.id,
      cantidadInventario: inventarios.cantidad,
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
      asc(inventarios.ordenFefo),
      asc(lotes.createdAt),
    )
    .for('update')

  const asignaciones: AsignacionInventario[] = []
  let restante = cantidad

  for (const candidato of candidatos) {
    if (restante === 0) break

    const disponible = Math.min(candidato.cantidadInventario, candidato.cantidadDisponibleLote)
    const tomar = Math.min(restante, disponible)
    if (tomar <= 0) continue

    asignaciones.push({
      loteId: candidato.loteId,
      inventarioId: candidato.inventarioId,
      cantidad: tomar,
    })
    restante -= tomar
  }

  if (restante > 0) {
    const [vencido] = await tx
      .select({ id: inventarios.id })
      .from(inventarios)
      .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
      .where(
        and(
          eq(lotes.productoId, productoId),
          eq(inventarios.presentacionId, presentacionId),
          eq(inventarios.activo, true),
          eq(lotes.activo, true),
          gt(inventarios.cantidad, 0),
          gt(lotes.cantidadDisponible, 0),
          lt(lotes.fechaVencimiento, ahora),
        ),
      )
      .limit(1)

    if (vencido) {
      throw new Error(`El producto "${nombreProducto}" ya está vencido y no se puede vender.`)
    }

    throw new Error(`No hay existencias suficientes para ${nombreProducto}. Faltan ${restante} unidad(es).`)
  }

  return asignaciones
}

function repartirSubtotal(subtotal: number, descuento: number, asignaciones: AsignacionInventario[], cantidadTotal: number) {
  let descuentoAcumulado = 0
  let subtotalAcumulado = 0

  return asignaciones.map((asignacion, indice) => {
    const esUltimo = indice === asignaciones.length - 1
    const proporcion = asignacion.cantidad / cantidadTotal
    const descuentoParte = esUltimo
      ? Math.round((descuento - descuentoAcumulado + Number.EPSILON) * 100) / 100
      : Math.round((descuento * proporcion + Number.EPSILON) * 100) / 100
    const subtotalParte = esUltimo
      ? Math.round((subtotal - subtotalAcumulado + Number.EPSILON) * 100) / 100
      : Math.round((subtotal * proporcion + Number.EPSILON) * 100) / 100

    descuentoAcumulado = Math.round((descuentoAcumulado + descuentoParte + Number.EPSILON) * 100) / 100
    subtotalAcumulado = Math.round((subtotalAcumulado + subtotalParte + Number.EPSILON) * 100) / 100

    return {
      ...asignacion,
      descuento: Math.max(0, descuentoParte),
      subtotal: Math.max(0, subtotalParte),
    }
  })
}

export async function crearVenta(
  entrada: unknown,
  contexto: {
    usuarioId: string
    puedeEditarPrecio: boolean
    puedeAplicarDescuento: boolean
  },
): Promise<VentaCreada> {
  const datos = validarCrearVentaInput(entrada, {
    puedeEditarPrecio: contexto.puedeEditarPrecio,
    puedeAplicarDescuento: contexto.puedeAplicarDescuento,
  })

  const idsPresentaciones = [...new Set(datos.items.map((item) => item.presentacionId))]
  const presentaciones = await obtenerPresentacionesVenta(idsPresentaciones)

  for (const id of idsPresentaciones) {
    if (!presentaciones.has(id)) {
      throw new Error('Una de las presentaciones seleccionadas no existe.')
    }
  }

  for (const item of datos.items) {
    const presentacion = presentaciones.get(item.presentacionId)
    if (!presentacion) {
      throw new Error('Una de las presentaciones seleccionadas no existe.')
    }
    if (!presentacion.productoActivo || !presentacion.presentacionActiva) {
      throw new Error(`La presentación de ${presentacion.nombreProducto} no está disponible para la venta.`)
    }
  }

  const precios = new Map<string, number>()
  for (const [id, presentacion] of presentaciones.entries()) {
    precios.set(id, presentacion.precioVenta)
  }

  const ventaNormalizada = normalizarVenta(datos, precios)

  return baseDatos.transaction(async (tx) => {
    const ventaId = randomUUID()
    const ahora = new Date()

    const [ventaInsertada] = await tx
      .insert(ventas)
      .values({
        id: ventaId,
        fecha: ahora,
        total: ventaNormalizada.total,
        subtotal: ventaNormalizada.subtotal,
        descuento: ventaNormalizada.descuento,
        impuesto: ventaNormalizada.impuesto,
        metodoPago: ventaNormalizada.metodoPago,
        estado: 'COMPLETADA',
        notas: null,
        nitReceptor: ventaNormalizada.nitReceptor,
        nombreReceptor: ventaNormalizada.nombreReceptor,
        direccionReceptor: ventaNormalizada.direccionReceptor,
        efectivoRecibido: ventaNormalizada.efectivoRecibido,
        cambio: ventaNormalizada.cambio,
        usuarioId: contexto.usuarioId,
        clienteId: ventaNormalizada.clienteId,
        createdAt: ahora,
        updatedAt: ahora,
      })
      .returning({
        id: ventas.id,
        numero: ventas.numero,
        total: ventas.total,
        cambio: ventas.cambio,
        estado: ventas.estado,
      })

    if (!ventaInsertada) {
      throw new Error('No se pudo registrar la venta.')
    }

    for (const item of ventaNormalizada.items) {
      const presentacion = presentaciones.get(item.presentacionId)
      if (!presentacion) {
        throw new Error('Una de las presentaciones seleccionadas no existe.')
      }

      if (presentacion.esServicio) {
        await tx.insert(ventaItems).values({
          id: randomUUID(),
          cantidad: item.cantidad,
          precioUnit: item.precioUnit,
          descuento: item.descuento,
          subtotal: item.subtotal,
          presentacionId: item.presentacionId,
          ventaId,
          loteId: null,
          cantidadUnidades: item.cantidad,
        })
        continue
      }

      const asignaciones = await obtenerAsignacionesFEFO(
        tx,
        presentacion.productoId,
        item.presentacionId,
        item.cantidad,
        presentacion.nombreProducto,
      )

      const partes = repartirSubtotal(item.subtotal, item.descuento, asignaciones, item.cantidad)

      for (const parte of partes) {
        await tx
          .update(inventarios)
          .set({
            cantidad: sql`${inventarios.cantidad} - ${parte.cantidad}`,
            updatedAt: ahora,
          })
          .where(eq(inventarios.id, parte.inventarioId))

        await tx.insert(ventaItems).values({
          id: randomUUID(),
          cantidad: parte.cantidad,
          precioUnit: item.precioUnit,
          descuento: parte.descuento,
          subtotal: parte.subtotal,
          presentacionId: item.presentacionId,
          ventaId,
          loteId: parte.loteId,
          cantidadUnidades: parte.cantidad,
        })
      }

      const idsLotes = [...new Set(partes.map((parte) => parte.loteId))]
      for (const loteId of idsLotes) {
        await sincronizarCantidadesLote(tx, loteId)

        const [lote] = await tx
          .select({ cantidadDisponible: lotes.cantidadDisponible, estado: lotes.estado })
          .from(lotes)
          .where(eq(lotes.id, loteId))
          .limit(1)

        if (lote && lote.cantidadDisponible === 0 && lote.estado === 'DISPONIBLE') {
          await tx
            .update(lotes)
            .set({ estado: 'VENDIDO', updatedAt: ahora })
            .where(eq(lotes.id, loteId))
        }
      }
    }

    for (const pago of ventaNormalizada.pagos) {
      await tx.insert(pagos).values({
        id: randomUUID(),
        ventaId,
        metodoPago: pago.metodoPago,
        monto: pago.monto,
        createdAt: ahora,
      })
    }

    return ventaInsertada
  })
}

export async function obtenerVenta(ventaId: string) {
  const [venta] = await baseDatos
    .select()
    .from(ventas)
    .where(eq(ventas.id, ventaId))
    .limit(1)

  if (!venta) {
    throw new Error('La venta no existe.')
  }

  const items = await baseDatos
    .select()
    .from(ventaItems)
    .where(eq(ventaItems.ventaId, ventaId))

  const pagosVenta = await baseDatos
    .select()
    .from(pagos)
    .where(eq(pagos.ventaId, ventaId))

  return { venta, items, pagos: pagosVenta }
}

export async function listarVentasRecientes(limite = 20) {
  const cantidad = Math.min(100, Math.max(1, Math.trunc(limite)))
  return baseDatos.select().from(ventas).orderBy(desc(ventas.fecha)).limit(cantidad)
}

export async function anularVenta(ventaId: string): Promise<{ id: string; estado: 'ANULADA' }> {
  if (typeof ventaId !== 'string' || ventaId.trim() === '') {
    throw new Error('La venta es obligatoria.')
  }

  return baseDatos.transaction(async (tx) => {
    const [venta] = await tx
      .select({ id: ventas.id, estado: ventas.estado })
      .from(ventas)
      .where(eq(ventas.id, ventaId))
      .limit(1)

    if (!venta) {
      throw new Error('La venta no existe.')
    }

    if (venta.estado === 'ANULADA') {
      throw new Error('La venta ya está anulada.')
    }

    if (venta.estado !== 'COMPLETADA') {
      throw new Error('Solo se pueden anular ventas completadas.')
    }

    const items = await tx
      .select({
        id: ventaItems.id,
        presentacionId: ventaItems.presentacionId,
        loteId: ventaItems.loteId,
        cantidad: ventaItems.cantidad,
        cantidadUnidades: ventaItems.cantidadUnidades,
      })
      .from(ventaItems)
      .where(eq(ventaItems.ventaId, ventaId))

    const ahora = new Date()

    for (const item of items) {
      if (!item.loteId) continue

      const cantidadARevertir = item.cantidadUnidades ?? item.cantidad
      if (!Number.isInteger(cantidadARevertir) || cantidadARevertir <= 0) {
        throw new Error('La cantidad a revertir no es válida.')
      }

      const [inventario] = await tx
        .select({ id: inventarios.id })
        .from(inventarios)
        .where(
          and(
            eq(inventarios.loteId, item.loteId),
            eq(inventarios.presentacionId, item.presentacionId),
          ),
        )
        .limit(1)

      if (!inventario) {
        throw new Error('No se encontró el inventario asociado al ítem de venta.')
      }

      await tx
        .update(inventarios)
        .set({
          cantidad: sql`${inventarios.cantidad} + ${cantidadARevertir}`,
          updatedAt: ahora,
        })
        .where(eq(inventarios.id, inventario.id))

      await sincronizarCantidadesLote(tx, item.loteId)

      const [lote] = await tx
        .select({
          id: lotes.id,
          estado: lotes.estado,
          cantidadDisponible: lotes.cantidadDisponible,
          fechaVencimiento: lotes.fechaVencimiento,
        })
        .from(lotes)
        .where(eq(lotes.id, item.loteId))
        .limit(1)

      if (!lote) {
        throw new Error('No se encontró el lote asociado al ítem de venta.')
      }

      if (lote.estado === 'DAÑADO' || lote.estado === 'RETIRADO') {
        continue
      }

      if (lote.cantidadDisponible > 0) {
        const nuevoEstado = lote.fechaVencimiento < ahora ? 'VENCIDO' : 'DISPONIBLE'
        await tx
          .update(lotes)
          .set({ estado: nuevoEstado, updatedAt: ahora })
          .where(eq(lotes.id, lote.id))
      }
    }

    const [ventaAnulada] = await tx
      .update(ventas)
      .set({ estado: 'ANULADA', updatedAt: ahora })
      .where(eq(ventas.id, ventaId))
      .returning({ id: ventas.id, estado: ventas.estado })

    if (!ventaAnulada) {
      throw new Error('No se pudo anular la venta.')
    }

    return { id: ventaAnulada.id, estado: 'ANULADA' }
  })
}

export type FiltrosVentas = {
  busqueda?: string
  fechaInicio?: Date
  fechaFin?: Date
  numero?: number
  clienteId?: string
  usuarioId?: string
  metodoPago?: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO'
  estado?: 'COMPLETADA' | 'ANULADA' | 'PENDIENTE' | 'FACTURADA'
  totalMin?: number
  totalMax?: number
  pagina?: number
  porPagina?: number
  ordenarPor?: 'fecha' | 'numero' | 'total'
  direccionOrden?: 'asc' | 'desc'
}

export type VentaListado = {
  id: string
  numero: number
  fecha: Date
  total: number
  subtotal: number
  descuento: number
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CREDITO'
  estado: 'COMPLETADA' | 'ANULADA' | 'PENDIENTE' | 'FACTURADA'
  cliente: string | null
  usuario: string
  nitReceptor: string | null
  nombreReceptor: string | null
}

export type ResultadoListadoVentas = {
  filas: VentaListado[]
  total: number
  sumaTotal: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

export async function listarVentas(filtros: FiltrosVentas = {}): Promise<ResultadoListadoVentas> {
  const pagina = Math.max(1, Math.trunc(filtros.pagina ?? 1))
  const porPagina = Math.min(100, Math.max(1, Math.trunc(filtros.porPagina ?? 20)))
  const direccionOrden = filtros.direccionOrden === 'asc' ? 'asc' : 'desc'
  const ordenarPor = filtros.ordenarPor ?? 'fecha'

  const condiciones: SQL[] = []

  if (filtros.fechaInicio) {
    condiciones.push(gte(ventas.fecha, filtros.fechaInicio))
  }
  if (filtros.fechaFin) {
    condiciones.push(lte(ventas.fecha, filtros.fechaFin))
  }
  if (typeof filtros.numero === 'number' && Number.isInteger(filtros.numero) && filtros.numero > 0) {
    condiciones.push(eq(ventas.numero, filtros.numero))
  }
  if (filtros.clienteId) {
    condiciones.push(eq(ventas.clienteId, filtros.clienteId))
  }
  if (filtros.usuarioId) {
    condiciones.push(eq(ventas.usuarioId, filtros.usuarioId))
  }
  if (filtros.metodoPago) {
    condiciones.push(eq(ventas.metodoPago, filtros.metodoPago))
  }
  if (filtros.estado) {
    condiciones.push(eq(ventas.estado, filtros.estado))
  }
  if (typeof filtros.totalMin === 'number' && Number.isFinite(filtros.totalMin)) {
    condiciones.push(gte(ventas.total, filtros.totalMin))
  }
  if (typeof filtros.totalMax === 'number' && Number.isFinite(filtros.totalMax)) {
    condiciones.push(lte(ventas.total, filtros.totalMax))
  }

  const busqueda = filtros.busqueda?.trim()
  if (busqueda) {
    const patron = `%${busqueda}%`
    const numeroBusqueda = Number.parseInt(busqueda, 10)
    const condicionesBusqueda: SQL[] = [
      ilike(clientes.nombre, patron),
      ilike(ventas.nitReceptor, patron),
      ilike(ventas.nombreReceptor, patron),
      ilike(usuarios.nombre, patron),
      sql`exists (
        select 1
        from ${ventaItems} vi
        inner join ${presentacionesProducto} pp on pp.id = vi."presentacionId"
        inner join ${productos} p on p.id = pp."productoId"
        left join ${lotes} l on l.id = vi."loteId"
        where vi."ventaId" = ${ventas.id}
          and (
            p.nombre ilike ${patron}
            or coalesce(vi."loteId"::text, '') ilike ${patron}
            or coalesce(l.numero, '') ilike ${patron}
          )
      )`,
    ]

    if (Number.isInteger(numeroBusqueda) && numeroBusqueda > 0) {
      condicionesBusqueda.push(eq(ventas.numero, numeroBusqueda))
    }

    const condicionBusqueda = or(...condicionesBusqueda)
    if (condicionBusqueda) {
      condiciones.push(condicionBusqueda)
    }
  }

  const where = condiciones.length > 0 ? and(...condiciones) : undefined

  const columnaOrden =
    ordenarPor === 'numero' ? ventas.numero : ordenarPor === 'total' ? ventas.total : ventas.fecha
  const orden = direccionOrden === 'asc' ? asc(columnaOrden) : desc(columnaOrden)
  const ordenSecundario = direccionOrden === 'asc' ? asc(ventas.numero) : desc(ventas.numero)

  const [agregado] = await baseDatos
    .select({
      total: countDistinct(ventas.id),
      sumaTotal: sql<number>`coalesce(sum(${ventas.total}), 0)`,
    })
    .from(ventas)
    .leftJoin(clientes, eq(clientes.id, ventas.clienteId))
    .innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
    .where(where)

  const total = Number(agregado?.total ?? 0)
  const sumaTotal = Math.round((Number(agregado?.sumaTotal ?? 0) + Number.EPSILON) * 100) / 100
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
  const paginaSegura = Math.min(pagina, totalPaginas)
  const offset = (paginaSegura - 1) * porPagina

  const filas = await baseDatos
    .select({
      id: ventas.id,
      numero: ventas.numero,
      fecha: ventas.fecha,
      total: ventas.total,
      subtotal: ventas.subtotal,
      descuento: ventas.descuento,
      metodoPago: ventas.metodoPago,
      estado: ventas.estado,
      cliente: clientes.nombre,
      usuario: usuarios.nombre,
      nitReceptor: ventas.nitReceptor,
      nombreReceptor: ventas.nombreReceptor,
    })
    .from(ventas)
    .leftJoin(clientes, eq(clientes.id, ventas.clienteId))
    .innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
    .where(where)
    .orderBy(orden, ordenSecundario)
    .limit(porPagina)
    .offset(offset)

  return {
    filas,
    total,
    sumaTotal,
    pagina: paginaSegura,
    porPagina,
    totalPaginas,
  }
}

export async function listarUsuariosVentas() {
  return baseDatos
    .select({ id: usuarios.id, nombre: usuarios.nombre })
    .from(usuarios)
    .orderBy(asc(usuarios.nombre))
}

export async function listarClientesVentas() {
  return baseDatos
    .select({ id: clientes.id, nombre: clientes.nombre })
    .from(clientes)
    .orderBy(asc(clientes.nombre))
}
