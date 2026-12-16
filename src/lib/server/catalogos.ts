import { randomUUID } from 'node:crypto'
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  ne,
  or,
  sql,
  type InferInsertModel,
  type InferSelectModel,
} from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { normalizarTexto } from '#lib/texto.js'
import { condicionBusquedaFuzzyVariasColumnas, ordenSimilitudBusqueda } from './busqueda.js'
import {
  categorias,
  clientes,
  componentes,
  laboratorios,
  presentacionesProducto,
  productosComponentes,
  tiposPresentacion,
  unidadesMedida,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type Categoria = InferSelectModel<typeof categorias>
export type Laboratorio = InferSelectModel<typeof laboratorios>
export type Componente = InferSelectModel<typeof componentes>
export type TipoPresentacion = InferSelectModel<typeof tiposPresentacion>
export type UnidadMedida = InferSelectModel<typeof unidadesMedida>
export type Cliente = InferSelectModel<typeof clientes>

export type TipoCatalogo =
  | 'categorias'
  | 'laboratorios'
  | 'componentes'
  | 'tipos-presentacion'
  | 'unidades-medida'
  | 'clientes'

type FilaPorTipo = {
  categorias: Categoria
  laboratorios: Laboratorio
  componentes: Componente
  'tipos-presentacion': TipoPresentacion
  'unidades-medida': UnidadMedida
  clientes: Cliente
}

type DatosCrearPorTipo = {
  categorias: Omit<
    InferInsertModel<typeof categorias>,
    'id' | 'createdAt' | 'updatedAt'
  >
  laboratorios: Omit<
    InferInsertModel<typeof laboratorios>,
    'id' | 'createdAt' | 'updatedAt'
  >
  componentes: Omit<
    InferInsertModel<typeof componentes>,
    'id' | 'createdAt' | 'updatedAt'
  >
  'tipos-presentacion': Omit<
    InferInsertModel<typeof tiposPresentacion>,
    'id' | 'createdAt' | 'updatedAt'
  >
  'unidades-medida': Omit<
    InferInsertModel<typeof unidadesMedida>,
    'id' | 'createdAt' | 'updatedAt'
  >
  clientes: Omit<InferInsertModel<typeof clientes>, 'id' | 'createdAt' | 'updatedAt'>
}

export type OpcionesListado = {
  busqueda?: string
  mostrarInactivos?: boolean
  pagina?: number
  porPagina?: number
  direccionOrden?: 'asc' | 'desc'
}

export type ResultadoListado<TFila> = {
  filas: TFila[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

// Todas las tablas de catálogo comparten id, nombre, activo, createdAt y
// updatedAt; la definición interna solo expone esas columnas comunes.
type DefinicionCatalogo = {
  etiqueta: string
  tabla: PgTable
  columnaId: PgColumn
  columnaNombre: PgColumn
  columnaAbreviatura?: PgColumn
  columnaCedula?: PgColumn
  columnaActivo: PgColumn
  columnaActualizadaEn: PgColumn
  columnasBusqueda: PgColumn[]
}

const DEFINICIONES: Record<TipoCatalogo, DefinicionCatalogo> = {
  categorias: {
    etiqueta: 'Categoría',
    tabla: categorias,
    columnaId: categorias.id,
    columnaNombre: categorias.nombre,
    columnaActivo: categorias.activo,
    columnaActualizadaEn: categorias.updatedAt,
    columnasBusqueda: [categorias.nombre, categorias.descripcion],
  },
  laboratorios: {
    etiqueta: 'Laboratorio',
    tabla: laboratorios,
    columnaId: laboratorios.id,
    columnaNombre: laboratorios.nombre,
    columnaActivo: laboratorios.activo,
    columnaActualizadaEn: laboratorios.updatedAt,
    columnasBusqueda: [
      laboratorios.nombre,
      laboratorios.pais,
      laboratorios.contacto,
      laboratorios.email,
    ],
  },
  componentes: {
    etiqueta: 'Componente',
    tabla: componentes,
    columnaId: componentes.id,
    columnaNombre: componentes.nombre,
    columnaActivo: componentes.activo,
    columnaActualizadaEn: componentes.updatedAt,
    columnasBusqueda: [componentes.nombre, componentes.descripcion],
  },
  'tipos-presentacion': {
    etiqueta: 'Tipo de presentación',
    tabla: tiposPresentacion,
    columnaId: tiposPresentacion.id,
    columnaNombre: tiposPresentacion.nombre,
    columnaAbreviatura: tiposPresentacion.abreviatura,
    columnaActivo: tiposPresentacion.activo,
    columnaActualizadaEn: tiposPresentacion.updatedAt,
    columnasBusqueda: [tiposPresentacion.nombre, tiposPresentacion.abreviatura],
  },
  'unidades-medida': {
    etiqueta: 'Unidad de medida',
    tabla: unidadesMedida,
    columnaId: unidadesMedida.id,
    columnaNombre: unidadesMedida.nombre,
    columnaAbreviatura: unidadesMedida.abreviatura,
    columnaActivo: unidadesMedida.activo,
    columnaActualizadaEn: unidadesMedida.updatedAt,
    columnasBusqueda: [
      unidadesMedida.nombre,
      unidadesMedida.abreviatura,
      unidadesMedida.tipo,
    ],
  },
  clientes: {
    etiqueta: 'Cliente',
    tabla: clientes,
    columnaId: clientes.id,
    columnaNombre: clientes.nombre,
    columnaCedula: clientes.cedula,
    columnaActivo: clientes.activo,
    columnaActualizadaEn: clientes.updatedAt,
    columnasBusqueda: [
      clientes.nombre,
      clientes.cedula,
      clientes.email,
      clientes.telefono,
    ],
  },
}

const POR_PAGINA_POR_DEFECTO = 20
const POR_PAGINA_MAXIMO = 100

// búsqueda fuzzy en busqueda.ts

const CAMPOS_SIN_NORMALIZAR_MINUSCULA = new Set([
  'abreviatura',
  'cedula',
  'telefono',
  'tipo',
])

function normalizarDatos(
  datos: Record<string, unknown>,
): Record<string, unknown> {
  const datosNormalizados: Record<string, unknown> = {}

  for (const [clave, valor] of Object.entries(datos)) {
    if (valor === undefined) continue

    if (typeof valor === 'string') {
      const texto = valor.trim()
      if (texto === '') {
        datosNormalizados[clave] = null
      } else if (clave === 'email') {
        datosNormalizados[clave] = texto.toLowerCase()
      } else if (CAMPOS_SIN_NORMALIZAR_MINUSCULA.has(clave)) {
        datosNormalizados[clave] = texto
      } else {
        datosNormalizados[clave] = normalizarTexto(texto)
      }
    } else {
      datosNormalizados[clave] = valor
    }
  }

  return datosNormalizados
}

async function verificarDuplicado(
  definicion: DefinicionCatalogo,
  columna: PgColumn,
  valor: string,
  mensaje: string,
  idExcluido?: string,
): Promise<void> {
  const condiciones = [sql`lower(${columna}) = lower(${valor})`]

  if (idExcluido) {
    condiciones.push(ne(definicion.columnaId, idExcluido))
  }

  const [existente] = await baseDatos
    .select({ id: definicion.columnaId })
    .from(definicion.tabla)
    .where(and(...condiciones))
    .limit(1)

  if (existente) {
    throw new Error(mensaje)
  }
}

async function verificarDuplicados(
  definicion: DefinicionCatalogo,
  datos: Record<string, unknown>,
  idExcluido?: string,
): Promise<void> {
  const nombre = datos.nombre

  if (typeof nombre === 'string' && nombre !== '') {
    await verificarDuplicado(
      definicion,
      definicion.columnaNombre,
      nombre,
      'Ya existe un registro con ese nombre.',
      idExcluido,
    )
  }

  const abreviatura = datos.abreviatura

  if (
    definicion.columnaAbreviatura &&
    typeof abreviatura === 'string' &&
    abreviatura !== ''
  ) {
    await verificarDuplicado(
      definicion,
      definicion.columnaAbreviatura,
      abreviatura,
      'Ya existe un registro con esa abreviatura.',
      idExcluido,
    )
  }

  const cedula = datos.cedula

  if (
    definicion.columnaCedula &&
    typeof cedula === 'string' &&
    cedula !== ''
  ) {
    await verificarDuplicado(
      definicion,
      definicion.columnaCedula,
      cedula,
      'Ya existe un cliente con esa cédula.',
      idExcluido,
    )
  }
}

type FilaInterna = {
  id: string
  nombre: string
  activo: boolean
  createdAt: Date
  updatedAt: Date
  [clave: string]: unknown
}

async function obtenerFilaInterna(
  definicion: DefinicionCatalogo,
  id: string,
): Promise<FilaInterna> {
  const [fila] = await baseDatos
    .select()
    .from(definicion.tabla)
    .where(eq(definicion.columnaId, id))
    .limit(1)

  if (!fila) {
    throw new Error('El registro no existe.')
  }

  return fila as unknown as FilaInterna
}

async function verificarPuedeDesactivar(
  tipo: TipoCatalogo,
  definicion: DefinicionCatalogo,
  id: string,
): Promise<void> {
  if (tipo === 'tipos-presentacion' || tipo === 'unidades-medida') {
    const columnaId =
      tipo === 'tipos-presentacion'
        ? presentacionesProducto.tipoPresentacionId
        : presentacionesProducto.unidadMedidaId

    const [presentacion] = await baseDatos
      .select({ id: presentacionesProducto.productoId })
      .from(presentacionesProducto)
      .where(and(eq(columnaId, id), eq(presentacionesProducto.activo, true)))
      .limit(1)

    if (presentacion) {
      throw new Error(
        `No se puede desactivar este ${definicion.etiqueta.toLowerCase()} porque se usa en una presentación activa.`,
      )
    }

    return
  }

  if (tipo === 'componentes') {
    const [asociado] = await baseDatos
      .select({ productoId: productosComponentes.productoId })
      .from(productosComponentes)
      .where(eq(productosComponentes.componenteId, id))
      .limit(1)

    if (asociado) {
      throw new Error(
        'No se puede desactivar este componente porque está asociado a un producto.',
      )
    }
  }
}

export async function listar<Tipo extends TipoCatalogo>(
  tipo: Tipo,
  opciones: OpcionesListado = {},
): Promise<ResultadoListado<FilaPorTipo[Tipo]>> {
  const definicion = DEFINICIONES[tipo]
  const pagina = Math.max(1, Math.trunc(opciones.pagina ?? 1))
  const porPagina = Math.min(
    POR_PAGINA_MAXIMO,
    Math.max(1, Math.trunc(opciones.porPagina ?? POR_PAGINA_POR_DEFECTO)),
  )
  const termino = opciones.busqueda?.trim() ?? ''

  const condiciones = []

  if (!opciones.mostrarInactivos) {
    condiciones.push(eq(definicion.columnaActivo, true))
  }

  if (termino !== '') {
    const condicionBusqueda = condicionBusquedaFuzzyVariasColumnas(
      definicion.columnasBusqueda,
      termino
    )

    if (condicionBusqueda) {
      condiciones.push(condicionBusqueda)
    }
  }

  const condicion = condiciones.length > 0 ? and(...condiciones) : undefined
  const ordenNombre =
    opciones.direccionOrden === 'desc'
      ? desc(definicion.columnaNombre)
      : asc(definicion.columnaNombre)
  const orden = termino !== ''
    ? [ordenSimilitudBusqueda(definicion.columnaNombre, termino), ordenNombre, asc(definicion.columnaId)]
    : [ordenNombre, asc(definicion.columnaId)]

  const [totalResultado, filas] = await Promise.all([
    baseDatos
      .select({ total: count() })
      .from(definicion.tabla)
      .where(condicion),
    baseDatos
      .select()
      .from(definicion.tabla)
      .where(condicion)
      .orderBy(...orden)
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
  ])

  const total = totalResultado[0]?.total ?? 0

  return {
    filas: filas as unknown as FilaPorTipo[Tipo][],
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  }
}

export async function crear<Tipo extends TipoCatalogo>(
  tipo: Tipo,
  datos: DatosCrearPorTipo[Tipo],
): Promise<FilaPorTipo[Tipo]> {
  const definicion = DEFINICIONES[tipo]
  const datosNormalizados = normalizarDatos(
    datos as Record<string, unknown>,
  )

  if (typeof datosNormalizados.nombre !== 'string' || datosNormalizados.nombre === '') {
    throw new Error('El nombre es obligatorio.')
  }

  await verificarDuplicados(definicion, datosNormalizados)

  const ahora = new Date()
  const [fila] = await baseDatos
    .insert(definicion.tabla)
    .values({
      ...datosNormalizados,
      id: randomUUID(),
      activo: datosNormalizados.activo ?? true,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .returning()

  return fila as unknown as FilaPorTipo[Tipo]
}

export async function actualizar<Tipo extends TipoCatalogo>(
  tipo: Tipo,
  id: string,
  datos: Partial<Omit<DatosCrearPorTipo[Tipo], 'activo'>>,
): Promise<FilaPorTipo[Tipo]> {
  const definicion = DEFINICIONES[tipo]
  await obtenerFilaInterna(definicion, id)

  const datosNormalizados = normalizarDatos(datos as Record<string, unknown>)
  delete datosNormalizados.id
  delete datosNormalizados.createdAt
  delete datosNormalizados.updatedAt

  if (
    'nombre' in datosNormalizados &&
    (typeof datosNormalizados.nombre !== 'string' || datosNormalizados.nombre === '')
  ) {
    throw new Error('El nombre es obligatorio.')
  }

  await verificarDuplicados(definicion, datosNormalizados, id)

  const [fila] = await baseDatos
    .update(definicion.tabla)
    .set({ ...datosNormalizados, updatedAt: new Date() })
    .where(eq(definicion.columnaId, id))
    .returning()

  if (!fila) {
    throw new Error('El registro no existe.')
  }

  return fila as unknown as FilaPorTipo[Tipo]
}

export async function alternarActivo<Tipo extends TipoCatalogo>(
  tipo: Tipo,
  id: string,
  activo?: boolean,
): Promise<FilaPorTipo[Tipo]> {
  const definicion = DEFINICIONES[tipo]
  const filaActual = await obtenerFilaInterna(definicion, id)
  const nuevoEstado = activo ?? !filaActual.activo

  if (!nuevoEstado) {
    await verificarPuedeDesactivar(tipo, definicion, id)
  }

  const [fila] = await baseDatos
    .update(definicion.tabla)
    .set({ activo: nuevoEstado, updatedAt: new Date() })
    .where(eq(definicion.columnaId, id))
    .returning()

  if (!fila) {
    throw new Error('El registro no existe.')
  }

  return fila as unknown as FilaPorTipo[Tipo]
}
