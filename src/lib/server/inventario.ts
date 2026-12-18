import { randomUUID } from 'node:crypto'
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type InferSelectModel,
  type SQL,
} from 'drizzle-orm'
import {
  ajustesInventario,
  inventarios,
  lotes,
  presentacionesProducto,
  productos,
  tiposPresentacion,
  usuarios,
} from '../../schema.js'
import { baseDatos } from './db.js'
import {
  validarDatosLote,
  verificarProductoParaLote,
  type DatosLote,
  type EstadoLote,
  type Lote,
} from './lotes.js'

export type Transaccion = Parameters<Parameters<typeof baseDatos.transaction>[0]>[0]

export type Inventario = InferSelectModel<typeof inventarios>

export type DatosInventario = {
  presentacionId: string
  loteId: string
  cantidad: number
  stockMinimo: number
  precioCosto: number | null
  ubicacion: string | null
  ordenFefo: number
  activo?: boolean
}

export type DatosAjuste = {
  inventarioId: string
  delta: number
  motivo: string
  usuarioId: string
}

export type AjusteInventario = InferSelectModel<typeof ajustesInventario>

export type AjusteInventarioDetalle = AjusteInventario & {
  nombreProducto: string
  nombreTipoPresentacion: string
  numeroLote: string
  nombreUsuario: string
}

export type DatosPresentacionEntrada = {
  presentacionId: string
  cantidad: number
  stockMinimo: number
  precioCosto: number | null
  ubicacion: string | null
  ordenFefo: number
}

export type DatosEntradaInventario = {
  lote: DatosLote
  presentaciones: DatosPresentacionEntrada[]
}

export type ResultadoEntradaInventario = {
  lote: Lote
  inventarios: Inventario[]
}

export type InventarioDetalle = Inventario & {
  numeroLote: string
  fechaVencimiento: Date
  estadoLote: EstadoLote
  nombreProducto: string
  codigoProducto: string | null
  nombreTipoPresentacion: string
  codigoBarras: string | null
}

export type StockPresentacion = {
  presentacionId: string
  productoId: string
  nombreProducto: string
  nombreTipoPresentacion: string
  codigoBarras: string | null
  stockMinimo: number
  disponible: number
  totalLotes: number
}

export type OpcionesListadoInventario = {
  busqueda?: string
  productoId?: string | null
  presentacionId?: string | null
  loteId?: string | null
  estadoLote?: EstadoLote | null
  activo?: boolean | null
  pagina?: number
  porPagina?: number
  orden?: 'asc' | 'desc'
}

export type ResultadoListadoInventario = {
  filas: InventarioDetalle[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

const POR_PAGINA_POR_DEFECTO = 20
const POR_PAGINA_MAXIMA = 100

function validarEnteroNoNegativo(valor: number, etiqueta: string): void {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error(`${etiqueta} debe ser un entero mayor o igual a 0.`)
  }
}

function validarValoresInventario(
  datos: Pick<
    DatosInventario,
    'cantidad' | 'stockMinimo' | 'precioCosto' | 'ordenFefo'
  >,
): void {
  validarEnteroNoNegativo(datos.cantidad, 'La cantidad')
  validarEnteroNoNegativo(datos.stockMinimo, 'El stock mínimo')
  validarEnteroNoNegativo(datos.ordenFefo, 'El orden FEFO')

  if (
    datos.precioCosto !== null &&
    (!Number.isFinite(datos.precioCosto) || datos.precioCosto < 0)
  ) {
    throw new Error('El precio de costo debe ser mayor o igual a 0.')
  }
}

function validarDatosInventario(datos: DatosInventario): void {
  if (
    typeof datos.presentacionId !== 'string' ||
    datos.presentacionId.trim() === ''
  ) {
    throw new Error('La presentación es obligatoria.')
  }

  if (typeof datos.loteId !== 'string' || datos.loteId.trim() === '') {
    throw new Error('El lote es obligatorio.')
  }

  validarValoresInventario(datos)
}

function validarDatosAjuste(datos: DatosAjuste): void {
  if (
    typeof datos.inventarioId !== 'string' ||
    datos.inventarioId.trim() === ''
  ) {
    throw new Error('El inventario es obligatorio.')
  }

  if (!Number.isInteger(datos.delta) || datos.delta === 0) {
    throw new Error('El ajuste debe ser un entero distinto de cero.')
  }

  if (typeof datos.usuarioId !== 'string' || datos.usuarioId.trim() === '') {
    throw new Error('El usuario que realiza el ajuste es obligatorio.')
  }

  if (datos.delta < 0 && (typeof datos.motivo !== 'string' || datos.motivo.trim() === '')) {
    throw new Error('El motivo de la merma es obligatorio.')
  }
}

async function verificarPresentacion(id: string): Promise<void> {
  const [fila] = await baseDatos
    .select({
      activa: presentacionesProducto.activo,
      esServicio: productos.esServicio,
    })
    .from(presentacionesProducto)
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .where(eq(presentacionesProducto.id, id))
    .limit(1)

  if (!fila) {
    throw new Error('La presentación no existe.')
  }

  if (!fila.activa) {
    throw new Error('La presentación no está activa.')
  }

  if (fila.esServicio) {
    throw new Error('Los productos de servicio no admiten inventario.')
  }
}

async function verificarLote(id: string): Promise<void> {
  const [fila] = await baseDatos
    .select({ activo: lotes.activo })
    .from(lotes)
    .where(eq(lotes.id, id))
    .limit(1)

  if (!fila) {
    throw new Error('El lote no existe.')
  }

  if (!fila.activo) {
    throw new Error('El lote no está activo.')
  }
}

export async function sincronizarCantidadesLote(
  tx: Transaccion,
  loteId: string,
): Promise<void> {
  const [suma] = await tx
    .select({
      total: sql<number>`coalesce(sum(${inventarios.cantidad}), 0)`
        .mapWith(Number),
    })
    .from(inventarios)
    .where(and(eq(inventarios.loteId, loteId), eq(inventarios.activo, true)))

  const total = Number(suma?.total ?? 0)

  const [lote] = await tx
    .select({ cantidad: lotes.cantidad })
    .from(lotes)
    .where(eq(lotes.id, loteId))
    .limit(1)

  if (!lote) {
    throw new Error('El lote no existe.')
  }

  await tx
    .update(lotes)
    .set({
      cantidad: Math.max(lote.cantidad, total),
      cantidadDisponible: total,
      updatedAt: new Date(),
    })
    .where(eq(lotes.id, loteId))
}

function escaparPatronBusqueda(termino: string): string {
  return `%${termino.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`
}

export async function listarInventario(
  opciones: OpcionesListadoInventario = {},
): Promise<ResultadoListadoInventario> {
  const busqueda = opciones.busqueda?.trim() ?? ''
  const condiciones: Array<SQL | undefined> = []

  if (opciones.activo !== undefined && opciones.activo !== null) {
    condiciones.push(eq(inventarios.activo, opciones.activo))
  }

  if (opciones.productoId) {
    condiciones.push(eq(productos.id, opciones.productoId))
  }

  if (opciones.presentacionId) {
    condiciones.push(eq(inventarios.presentacionId, opciones.presentacionId))
  }

  if (opciones.loteId) {
    condiciones.push(eq(inventarios.loteId, opciones.loteId))
  }

  if (opciones.estadoLote) {
    condiciones.push(eq(lotes.estado, opciones.estadoLote))
  }

  if (busqueda !== '') {
    const patron = escaparPatronBusqueda(busqueda)
    condiciones.push(
      or(
        ilike(productos.nombre, patron),
        ilike(productos.codigo, patron),
        ilike(lotes.numero, patron),
        ilike(presentacionesProducto.codigoBarras, patron),
      ),
    )
  }

  const condicion = condiciones.length > 0 ? and(...condiciones) : undefined
  const pagina = Math.max(1, Math.trunc(opciones.pagina ?? 1))
  const porPagina = Math.min(
    POR_PAGINA_MAXIMA,
    Math.max(1, Math.trunc(opciones.porPagina ?? POR_PAGINA_POR_DEFECTO)),
  )
  const orden =
    opciones.orden === 'desc'
      ? desc(lotes.fechaVencimiento)
      : asc(lotes.fechaVencimiento)

  const consultaBase = baseDatos
    .select({
      inventario: inventarios,
      numeroLote: lotes.numero,
      fechaVencimiento: lotes.fechaVencimiento,
      estadoLote: lotes.estado,
      nombreProducto: productos.nombre,
      codigoProducto: productos.codigo,
      nombreTipoPresentacion: tiposPresentacion.nombre,
      codigoBarras: presentacionesProducto.codigoBarras,
    })
    .from(inventarios)
    .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, inventarios.presentacionId),
    )
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .where(condicion)

  const [filas, totalResultado] = await Promise.all([
    consultaBase.orderBy(orden).limit(porPagina).offset((pagina - 1) * porPagina),
    baseDatos
      .select({ total: count() })
      .from(inventarios)
      .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
      .innerJoin(
        presentacionesProducto,
        eq(presentacionesProducto.id, inventarios.presentacionId),
      )
      .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
      .where(condicion),
  ])

  const filasDetalle: InventarioDetalle[] = filas.map((fila) => ({
    ...fila.inventario,
    numeroLote: fila.numeroLote,
    fechaVencimiento: fila.fechaVencimiento,
    estadoLote: fila.estadoLote,
    nombreProducto: fila.nombreProducto,
    codigoProducto: fila.codigoProducto,
    nombreTipoPresentacion: fila.nombreTipoPresentacion,
    codigoBarras: fila.codigoBarras,
  }))

  const total = totalResultado[0]?.total ?? 0

  return {
    filas: filasDetalle,
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  }
}

export async function obtenerInventario(id: string): Promise<Inventario> {
  const [fila] = await baseDatos
    .select()
    .from(inventarios)
    .where(eq(inventarios.id, id))
    .limit(1)

  if (!fila) {
    throw new Error('El inventario no existe.')
  }

  return fila
}

export async function calcularStockPorPresentacion(
  opciones: { busqueda?: string; productoId?: string | null } = {},
): Promise<StockPresentacion[]> {
  const busqueda = opciones.busqueda?.trim() ?? ''
  const condiciones: Array<SQL | undefined> = [
    eq(productos.activo, true),
    eq(presentacionesProducto.activo, true),
    eq(productos.esServicio, false),
  ]

  if (opciones.productoId) {
    condiciones.push(eq(productos.id, opciones.productoId))
  }

  if (busqueda !== '') {
    const patron = escaparPatronBusqueda(busqueda)
    condiciones.push(
      or(
        ilike(productos.nombre, patron),
        ilike(productos.codigo, patron),
        ilike(presentacionesProducto.codigoBarras, patron),
      ),
    )
  }

  return baseDatos
    .select({
      presentacionId: presentacionesProducto.id,
      productoId: productos.id,
      nombreProducto: productos.nombre,
      nombreTipoPresentacion: tiposPresentacion.nombre,
      codigoBarras: presentacionesProducto.codigoBarras,
      stockMinimo: presentacionesProducto.stockMinimo,
      disponible: sql<number>`coalesce(sum(case when ${lotes.id} is not null then ${inventarios.cantidad} else 0 end), 0)`
        .mapWith(Number),
      totalLotes: sql<number>`count(distinct ${lotes.id})`.mapWith(Number),
    })
    .from(presentacionesProducto)
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .leftJoin(
      inventarios,
      and(
        eq(inventarios.presentacionId, presentacionesProducto.id),
        eq(inventarios.activo, true),
      ),
    )
    .leftJoin(
      lotes,
      and(
        eq(lotes.id, inventarios.loteId),
        eq(lotes.activo, true),
        eq(lotes.estado, 'DISPONIBLE'),
        gte(lotes.fechaVencimiento, new Date()),
      ),
    )
    .where(and(...condiciones))
    .groupBy(
      presentacionesProducto.id,
      productos.id,
      productos.nombre,
      tiposPresentacion.nombre,
      presentacionesProducto.codigoBarras,
      presentacionesProducto.stockMinimo,
    )
    .orderBy(asc(productos.nombre), asc(tiposPresentacion.nombre))
}

export async function crearInventario(
  datos: DatosInventario,
): Promise<Inventario> {
  validarDatosInventario(datos)
  await verificarPresentacion(datos.presentacionId)
  await verificarLote(datos.loteId)

  const ahora = new Date()

  return baseDatos.transaction(async (tx) => {
    const [fila] = await tx
      .insert(inventarios)
      .values({
        id: randomUUID(),
        presentacionId: datos.presentacionId,
        loteId: datos.loteId,
        cantidad: datos.cantidad,
        stockMinimo: datos.stockMinimo,
        precioCosto: datos.precioCosto,
        ubicacion: datos.ubicacion,
        ordenFefo: datos.ordenFefo,
        activo: datos.activo ?? true,
        createdAt: ahora,
        updatedAt: ahora,
      })
      .returning()

    if (!fila) {
      throw new Error('No se pudo crear el inventario.')
    }

    await sincronizarCantidadesLote(tx, datos.loteId)

    return fila
  })
}

export async function crearEntradaInventario(
  datos: DatosEntradaInventario,
): Promise<ResultadoEntradaInventario> {
  validarDatosLote(datos.lote)

  if (datos.lote.fechaVencimiento <= datos.lote.fechaRecepcion) {
    throw new Error('La fecha de vencimiento debe ser posterior a la fecha de recepción.')
  }

  if (!Array.isArray(datos.presentaciones) || datos.presentaciones.length === 0) {
    throw new Error('Debe agregar al menos una presentación.')
  }

  const ids = datos.presentaciones.map((presentacion) => presentacion.presentacionId)

  if (new Set(ids).size !== ids.length) {
    throw new Error('No se puede repetir la misma presentación en una entrada.')
  }

  for (const presentacion of datos.presentaciones) {
    validarValoresInventario(presentacion)
  }

  await verificarProductoParaLote(datos.lote.productoId)

  for (const id of ids) {
    await verificarPresentacion(id)

    const [fila] = await baseDatos
      .select({ productoId: presentacionesProducto.productoId })
      .from(presentacionesProducto)
      .where(eq(presentacionesProducto.id, id))
      .limit(1)

    if (fila?.productoId !== datos.lote.productoId) {
      throw new Error('Una presentación no pertenece al producto del lote.')
    }
  }

  const total = datos.presentaciones.reduce(
    (suma, presentacion) => suma + presentacion.cantidad,
    0,
  )

  if (total > datos.lote.cantidad) {
    throw new Error('La suma de las presentaciones no puede superar la cantidad del lote.')
  }

  const ahora = new Date()

  return baseDatos.transaction(async (tx) => {
    const [lote] = await tx
      .insert(lotes)
      .values({
        id: randomUUID(),
        numero: datos.lote.numero.trim(),
        productoId: datos.lote.productoId,
        fechaRecepcion: datos.lote.fechaRecepcion,
        fechaVencimiento: datos.lote.fechaVencimiento,
        cantidad: datos.lote.cantidad,
        cantidadDisponible: 0,
        precioCostoUnitario: datos.lote.precioCostoUnitario,
        estado: datos.lote.estado,
        activo: datos.lote.activo ?? true,
        createdAt: ahora,
        updatedAt: ahora,
      })
      .returning()

    if (!lote) {
      throw new Error('No se pudo crear el lote.')
    }

    const filas: Inventario[] = []

    for (const presentacion of datos.presentaciones) {
      const [fila] = await tx
        .insert(inventarios)
        .values({
          id: randomUUID(),
          presentacionId: presentacion.presentacionId,
          loteId: lote.id,
          cantidad: presentacion.cantidad,
          stockMinimo: presentacion.stockMinimo,
          precioCosto: presentacion.precioCosto,
          ubicacion: presentacion.ubicacion,
          ordenFefo: presentacion.ordenFefo,
          activo: true,
          createdAt: ahora,
          updatedAt: ahora,
        })
        .returning()

      if (!fila) {
        throw new Error('No se pudo crear el inventario.')
      }

      filas.push(fila)
    }

    await sincronizarCantidadesLote(tx, lote.id)

    const [loteFinal] = await tx
      .select()
      .from(lotes)
      .where(eq(lotes.id, lote.id))
      .limit(1)

    return { lote: loteFinal ?? lote, inventarios: filas }
  })
}

export async function ajustarInventario(
  datos: DatosAjuste,
): Promise<Inventario> {
  validarDatosAjuste(datos)

  return baseDatos.transaction(async (tx) => {
    const [inventario] = await tx
      .select()
      .from(inventarios)
      .where(eq(inventarios.id, datos.inventarioId))
      .limit(1)

    if (!inventario) {
      throw new Error('El inventario no existe.')
    }

    if (!inventario.activo) {
      throw new Error('El inventario no está activo.')
    }

    const nuevaCantidad = inventario.cantidad + datos.delta

    if (nuevaCantidad < 0) {
      throw new Error('La disminución supera la cantidad disponible.')
    }

    const [lote] = await tx
      .select()
      .from(lotes)
      .where(eq(lotes.id, inventario.loteId))
      .limit(1)

    if (!lote) {
      throw new Error('El lote no existe.')
    }

    const [fila] = await tx
      .update(inventarios)
      .set({ cantidad: nuevaCantidad, updatedAt: new Date() })
      .where(eq(inventarios.id, inventario.id))
      .returning()

    if (!fila) {
      throw new Error('No se pudo ajustar el inventario.')
    }

    await tx
      .update(lotes)
      .set({
        cantidad: Math.max(0, lote.cantidad + datos.delta),
        cantidadDisponible: Math.max(0, lote.cantidadDisponible + datos.delta),
        updatedAt: new Date(),
      })
      .where(eq(lotes.id, lote.id))

    await tx.insert(ajustesInventario).values({
      id: randomUUID(),
      inventarioId: inventario.id,
      loteId: lote.id,
      usuarioId: datos.usuarioId,
      cantidadAnterior: inventario.cantidad,
      cantidadNueva: nuevaCantidad,
      motivo: datos.delta < 0 ? datos.motivo.trim() : null,
      createdAt: new Date(),
    })

    await sincronizarCantidadesLote(tx, lote.id)

    return fila
  })
}

export async function listarAjustesPorLote(
  loteId: string,
): Promise<AjusteInventarioDetalle[]> {
  const filas = await baseDatos
    .select({
      ajuste: ajustesInventario,
      nombreProducto: productos.nombre,
      nombreTipoPresentacion: tiposPresentacion.nombre,
      numeroLote: lotes.numero,
      nombreUsuario: usuarios.nombre,
    })
    .from(ajustesInventario)
    .innerJoin(inventarios, eq(inventarios.id, ajustesInventario.inventarioId))
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, inventarios.presentacionId),
    )
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .innerJoin(lotes, eq(lotes.id, ajustesInventario.loteId))
    .innerJoin(usuarios, eq(usuarios.id, ajustesInventario.usuarioId))
    .where(eq(ajustesInventario.loteId, loteId))
    .orderBy(desc(ajustesInventario.createdAt))

  return filas.map((fila) => ({
    ...fila.ajuste,
    nombreProducto: fila.nombreProducto,
    nombreTipoPresentacion: fila.nombreTipoPresentacion,
    numeroLote: fila.numeroLote,
    nombreUsuario: fila.nombreUsuario,
  }))
}

export async function listarAjustesInventario(
  limite = 100,
): Promise<AjusteInventarioDetalle[]> {
  const filas = await baseDatos
    .select({
      ajuste: ajustesInventario,
      nombreProducto: productos.nombre,
      nombreTipoPresentacion: tiposPresentacion.nombre,
      numeroLote: lotes.numero,
      nombreUsuario: usuarios.nombre,
    })
    .from(ajustesInventario)
    .innerJoin(inventarios, eq(inventarios.id, ajustesInventario.inventarioId))
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, inventarios.presentacionId),
    )
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .innerJoin(lotes, eq(lotes.id, ajustesInventario.loteId))
    .innerJoin(usuarios, eq(usuarios.id, ajustesInventario.usuarioId))
    .orderBy(desc(ajustesInventario.createdAt))
    .limit(limite)

  return filas.map((fila) => ({
    ...fila.ajuste,
    nombreProducto: fila.nombreProducto,
    nombreTipoPresentacion: fila.nombreTipoPresentacion,
    numeroLote: fila.numeroLote,
    nombreUsuario: fila.nombreUsuario,
  }))
}

export async function alternarActivoInventario(
  id: string,
  activo?: boolean,
): Promise<Inventario> {
  const inventarioActual = await obtenerInventario(id)
  const nuevoEstado = activo ?? !inventarioActual.activo

  return baseDatos.transaction(async (tx) => {
    const [fila] = await tx
      .update(inventarios)
      .set({ activo: nuevoEstado, updatedAt: new Date() })
      .where(eq(inventarios.id, id))
      .returning()

    if (!fila) {
      throw new Error('El inventario no existe.')
    }

    await sincronizarCantidadesLote(tx, inventarioActual.loteId)

    return fila
  })
}

export async function listarLotesParaPresentacion(
  presentacionId: string,
): Promise<Array<{ loteId: string; numero: string; cantidad: number }>> {
  return baseDatos
    .select({
      loteId: lotes.id,
      numero: lotes.numero,
      cantidad: inventarios.cantidad,
    })
    .from(inventarios)
    .innerJoin(
      lotes,
      and(
        eq(lotes.id, inventarios.loteId),
        eq(lotes.activo, true),
        eq(lotes.estado, 'DISPONIBLE'),
        gte(lotes.fechaVencimiento, new Date()),
      ),
    )
    .where(
      and(
        eq(inventarios.presentacionId, presentacionId),
        eq(inventarios.activo, true),
        inArray(lotes.estado, ['DISPONIBLE']),
      ),
    )
    .orderBy(asc(lotes.fechaVencimiento))
}
