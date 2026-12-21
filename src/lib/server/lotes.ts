import { randomUUID } from 'node:crypto'
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  lt,
  lte,
  or,
  type InferSelectModel,
  type SQL,
} from 'drizzle-orm'
import {
  inventarios,
  lotes,
  presentacionesProducto,
  productos,
  tiposPresentacion,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type Lote = InferSelectModel<typeof lotes>
export type EstadoLote = Lote['estado']

export type DatosLote = {
  numero: string
  productoId: string
  fechaRecepcion: Date
  fechaVencimiento: Date
  cantidad: number
  cantidadDisponible: number
  precioCostoUnitario: number | null
  estado: EstadoLote
  activo?: boolean
}

export type DatosEdicionLote = {
  fechaRecepcion: Date
  fechaVencimiento: Date
  estado: EstadoLote
}

export type LoteConProducto = Lote & {
  nombreProducto: string
  codigoProducto: string | null
  presentaciones: string[]
}

export type OpcionesListadoLotes = {
  busqueda?: string
  productoId?: string | null
  estado?: EstadoLote | null
  activo?: boolean | null
  fechaDesde?: Date | null
  fechaHasta?: Date | null
  vencenEnDias?: number | null
  pagina?: number
  porPagina?: number
  orden?: 'asc' | 'desc'
}

export type ResultadoListadoLotes = {
  filas: LoteConProducto[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

const ESTADOS_LOTE: EstadoLote[] = [
  'DISPONIBLE',
  'RESERVADO',
  'VENDIDO',
  'VENCIDO',
  'DAÑADO',
  'RETIRADO',
]
const POR_PAGINA_POR_DEFECTO = 20
const POR_PAGINA_MAXIMA = 100
const MILISEGUNDOS_POR_DIA = 86_400_000

function validarEnteroNoNegativo(valor: number, etiqueta: string): void {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error(`${etiqueta} debe ser un entero mayor o igual a 0.`)
  }
}

function validarFecha(valor: Date, etiqueta: string): void {
  if (!(valor instanceof Date) || Number.isNaN(valor.getTime())) {
    throw new Error(`${etiqueta} no es válida.`)
  }
}

export function validarDatosLote(datos: DatosLote): void {
  if (typeof datos.numero !== 'string' || datos.numero.trim() === '') {
    throw new Error('El número de lote es obligatorio.')
  }

  if (typeof datos.productoId !== 'string' || datos.productoId.trim() === '') {
    throw new Error('El producto es obligatorio.')
  }

  if (!ESTADOS_LOTE.includes(datos.estado)) {
    throw new Error('El estado del lote no es válido.')
  }

  validarFecha(datos.fechaRecepcion, 'La fecha de recepción')
  validarFecha(datos.fechaVencimiento, 'La fecha de vencimiento')
  validarEnteroNoNegativo(datos.cantidad, 'La cantidad')
  validarEnteroNoNegativo(datos.cantidadDisponible, 'La cantidad disponible')

  if (datos.cantidadDisponible > datos.cantidad) {
    throw new Error('La cantidad disponible no puede ser mayor que la cantidad del lote.')
  }

  if (
    datos.precioCostoUnitario !== null &&
    (!Number.isFinite(datos.precioCostoUnitario) || datos.precioCostoUnitario < 0)
  ) {
    throw new Error('El precio de costo unitario debe ser mayor o igual a 0.')
  }
}

export async function verificarProductoParaLote(productoId: string): Promise<void> {
  const [fila] = await baseDatos
    .select({ esServicio: productos.esServicio })
    .from(productos)
    .where(eq(productos.id, productoId))
    .limit(1)

  if (!fila) {
    throw new Error('El producto no existe.')
  }

  if (fila.esServicio) {
    throw new Error('Los productos de servicio no admiten lotes.')
  }
}

function escaparPatronBusqueda(termino: string): string {
  return `%${termino.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`
}

async function abreviaturasPresentacionesPorLote(
  loteIds: string[],
): Promise<Map<string, string[]>> {
  const mapa = new Map<string, string[]>()

  if (loteIds.length === 0) {
    return mapa
  }

  const filas = await baseDatos
    .select({
      loteId: inventarios.loteId,
      abreviatura: tiposPresentacion.abreviatura,
    })
    .from(inventarios)
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, inventarios.presentacionId),
    )
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .where(inArray(inventarios.loteId, loteIds))

  for (const fila of filas) {
    const abreviaturas = mapa.get(fila.loteId) ?? []
    if (!abreviaturas.includes(fila.abreviatura)) {
      abreviaturas.push(fila.abreviatura)
    }
    mapa.set(fila.loteId, abreviaturas)
  }

  return mapa
}

export async function listarLotes(
  opciones: OpcionesListadoLotes = {},
): Promise<ResultadoListadoLotes> {
  const busqueda = opciones.busqueda?.trim() ?? ''
  const condiciones: Array<SQL | undefined> = []

  if (opciones.activo !== undefined && opciones.activo !== null) {
    condiciones.push(eq(lotes.activo, opciones.activo))
  }

  if (opciones.productoId) {
    condiciones.push(eq(lotes.productoId, opciones.productoId))
  }

  if (opciones.estado) {
    condiciones.push(eq(lotes.estado, opciones.estado))
  }

  if (opciones.fechaDesde) {
    condiciones.push(gte(lotes.fechaRecepcion, opciones.fechaDesde))
  }

  if (opciones.fechaHasta) {
    condiciones.push(lte(lotes.fechaRecepcion, opciones.fechaHasta))
  }

  if (
    opciones.vencenEnDias !== undefined &&
    opciones.vencenEnDias !== null &&
    Number.isFinite(opciones.vencenEnDias)
  ) {
    const ahora = new Date()
    const limite = new Date(
      ahora.getTime() + opciones.vencenEnDias * MILISEGUNDOS_POR_DIA,
    )
    condiciones.push(
      and(
        gte(lotes.fechaVencimiento, ahora),
        lte(lotes.fechaVencimiento, limite),
      ),
    )
  }

  if (busqueda !== '') {
    const patron = escaparPatronBusqueda(busqueda)
    condiciones.push(
      or(
        ilike(lotes.numero, patron),
        ilike(productos.nombre, patron),
        ilike(productos.codigo, patron),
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

  const [totalResultado, filas] = await Promise.all([
    baseDatos
      .select({ total: count() })
      .from(lotes)
      .innerJoin(productos, eq(productos.id, lotes.productoId))
      .where(condicion),
    baseDatos
      .select({
        lote: lotes,
        nombreProducto: productos.nombre,
        codigoProducto: productos.codigo,
      })
      .from(lotes)
      .innerJoin(productos, eq(productos.id, lotes.productoId))
      .where(condicion)
      .orderBy(orden)
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
  ])

  const total = totalResultado[0]?.total ?? 0
  const presentacionesPorLote = await abreviaturasPresentacionesPorLote(
    filas.map((fila) => fila.lote.id),
  )
  const filasConProducto: LoteConProducto[] = filas.map((fila) => ({
    ...fila.lote,
    nombreProducto: fila.nombreProducto,
    codigoProducto: fila.codigoProducto,
    presentaciones: presentacionesPorLote.get(fila.lote.id) ?? [],
  }))

  return {
    filas: filasConProducto,
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  }
}

export async function obtenerLote(id: string): Promise<Lote> {
  const [fila] = await baseDatos
    .select()
    .from(lotes)
    .where(eq(lotes.id, id))
    .limit(1)

  if (!fila) {
    throw new Error('El lote no existe.')
  }

  return fila
}

export async function crearLote(datos: DatosLote): Promise<Lote> {
  validarDatosLote(datos)

  if (datos.fechaVencimiento <= datos.fechaRecepcion) {
    throw new Error('La fecha de vencimiento debe ser posterior a la fecha de recepción.')
  }

  await verificarProductoParaLote(datos.productoId)

  const ahora = new Date()
  const [fila] = await baseDatos
    .insert(lotes)
    .values({
      id: randomUUID(),
      numero: datos.numero.trim(),
      productoId: datos.productoId,
      fechaRecepcion: datos.fechaRecepcion,
      fechaVencimiento: datos.fechaVencimiento,
      cantidad: datos.cantidad,
      cantidadDisponible: datos.cantidadDisponible,
      precioCostoUnitario: datos.precioCostoUnitario,
      estado: datos.estado,
      activo: datos.activo ?? true,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .returning()

  if (!fila) {
    throw new Error('No se pudo crear el lote.')
  }

  return fila
}

export async function actualizarLote(
  id: string,
  datos: DatosEdicionLote,
): Promise<Lote> {
  if (!ESTADOS_LOTE.includes(datos.estado)) {
    throw new Error('El estado del lote no es válido.')
  }

  validarFecha(datos.fechaRecepcion, 'La fecha de recepción')
  validarFecha(datos.fechaVencimiento, 'La fecha de vencimiento')

  if (datos.fechaVencimiento <= datos.fechaRecepcion) {
    throw new Error('La fecha de vencimiento debe ser posterior a la fecha de recepción.')
  }

  await obtenerLote(id)

  const ahora = new Date()
  let estado = datos.estado

  if (datos.fechaVencimiento < ahora) {
    if (estado === 'DISPONIBLE' || estado === 'RESERVADO') {
      estado = 'VENCIDO'
    }
  } else if (estado === 'VENCIDO') {
    estado = 'DISPONIBLE'
  }

  const [fila] = await baseDatos
    .update(lotes)
    .set({
      fechaRecepcion: datos.fechaRecepcion,
      fechaVencimiento: datos.fechaVencimiento,
      estado,
      updatedAt: ahora,
    })
    .where(eq(lotes.id, id))
    .returning()

  if (!fila) {
    throw new Error('El lote no existe.')
  }

  return fila
}

export async function marcarLotesVendidos(): Promise<number> {
  const filas = await baseDatos
    .update(lotes)
    .set({ estado: 'VENDIDO', updatedAt: new Date() })
    .where(
      and(
        eq(lotes.estado, 'DISPONIBLE'),
        eq(lotes.cantidadDisponible, 0),
        eq(lotes.activo, true),
      ),
    )
    .returning({ id: lotes.id })

  return filas.length
}

export async function marcarLotesVencidos(): Promise<number> {
  const ahora = new Date()
  const filas = await baseDatos
    .update(lotes)
    .set({ estado: 'VENCIDO', updatedAt: ahora })
    .where(
      and(
        eq(lotes.estado, 'DISPONIBLE'),
        eq(lotes.activo, true),
        lt(lotes.fechaVencimiento, ahora),
        gt(lotes.cantidadDisponible, 0),
      ),
    )
    .returning({ id: lotes.id })

  return filas.length
}

export async function alternarActivoLote(
  id: string,
  activo?: boolean,
): Promise<Lote> {
  const loteActual = await obtenerLote(id)
  const nuevoEstado = activo ?? !loteActual.activo

  const [fila] = await baseDatos
    .update(lotes)
    .set({ activo: nuevoEstado, updatedAt: new Date() })
    .where(eq(lotes.id, id))
    .returning()

  if (!fila) {
    throw new Error('El lote no existe.')
  }

  return fila
}
