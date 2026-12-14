import { randomUUID } from 'node:crypto'
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type InferSelectModel,
  type SQL,
} from 'drizzle-orm'
import {
  categorias,
  componentes,
  laboratorios,
  productos,
  productosComponentes,
  presentacionesProducto,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type Producto = InferSelectModel<typeof productos>
export type Presentacion = InferSelectModel<typeof presentacionesProducto>
export type Componente = InferSelectModel<typeof componentes>

export type DatosProducto = {
  nombre: string
  descripcion?: string | null
  codigo?: string | null
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  activo?: boolean
  categoriaId?: string | null
  laboratorioId?: string | null
}

export type ProductoDetalle = Producto & {
  presentaciones: Presentacion[]
  componentes: Componente[]
}

export type ProductoConPresentaciones = Producto & {
  totalPresentaciones: number
}

export type OpcionesListadoProductos = {
  busqueda?: string
  mostrarInactivos?: boolean
  filtroRequiereReceta?: boolean | null
  filtroControlEspecial?: boolean | null
  filtroEsServicio?: boolean | null
  categoriaId?: string | null
  laboratorioId?: string | null
  pagina?: number
  porPagina?: number
  orden?: 'asc' | 'desc'
}

export type ResultadoListado<T> = {
  filas: T[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

const MAXIMO_LONGITUD_CODIGO = 50
const POR_PAGINA_POR_DEFECTO = 20
const POR_PAGINA_MAXIMA = 100

function normalizarTextoOpcional(
  valor: string | null | undefined,
): string | null {
  if (valor === null || valor === undefined) return null

  const texto = valor.trim()
  return texto === '' ? null : texto
}

function escaparPatronBusqueda(termino: string): string {
  return `%${termino.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`
}

async function verificarCategoriaActiva(id: string): Promise<void> {
  const [fila] = await baseDatos
    .select()
    .from(categorias)
    .where(eq(categorias.id, id))
    .limit(1)

  if (!fila || !fila.activo) {
    throw new Error('La categoría no existe o no está activa.')
  }
}

async function verificarLaboratorioActivo(id: string): Promise<void> {
  const [fila] = await baseDatos
    .select()
    .from(laboratorios)
    .where(eq(laboratorios.id, id))
    .limit(1)

  if (!fila || !fila.activo) {
    throw new Error('El laboratorio no existe o no está activo.')
  }
}

async function verificarCodigoDuplicado(
  codigo: string,
  idExcluido?: string,
): Promise<void> {
  const [existente] = await baseDatos
    .select({ id: productos.id })
    .from(productos)
    .where(
      and(
        eq(productos.activo, true),
        sql`lower(${productos.codigo}) = lower(${codigo})`,
      ),
    )
    .limit(1)

  if (existente && existente.id !== idExcluido) {
    throw new Error('Ya existe un producto con ese código.')
  }
}

async function idsCoincidenConBusqueda(termino: string): Promise<string[]> {
  const patron = escaparPatronBusqueda(termino)
  const ids = new Set<string>()

  const filasNombre = await baseDatos
    .select({ id: productos.id })
    .from(productos)
    .where(or(ilike(productos.nombre, patron), ilike(productos.codigo, patron)))

  for (const fila of filasNombre) {
    ids.add(fila.id)
  }

  const filasComponentes = await baseDatos
    .select({ productoId: productosComponentes.productoId })
    .from(productosComponentes)
    .innerJoin(componentes, eq(componentes.id, productosComponentes.componenteId))
    .where(ilike(componentes.nombre, patron))

  for (const fila of filasComponentes) {
    ids.add(fila.productoId)
  }

  const filasCategorias = await baseDatos
    .select({ id: productos.id })
    .from(productos)
    .innerJoin(categorias, eq(categorias.id, productos.categoriaId))
    .where(ilike(categorias.nombre, patron))

  for (const fila of filasCategorias) {
    ids.add(fila.id)
  }

  const filasLaboratorios = await baseDatos
    .select({ id: productos.id })
    .from(productos)
    .innerJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
    .where(ilike(laboratorios.nombre, patron))

  for (const fila of filasLaboratorios) {
    ids.add(fila.id)
  }

  return [...ids]
}

async function conConteoPresentaciones(
  filas: Producto[],
): Promise<ProductoConPresentaciones[]> {
  const ids = filas.map((fila) => fila.id)

  if (ids.length === 0) {
    return filas.map((fila) => ({ ...fila, totalPresentaciones: 0 }))
  }

  const filasConteo = await baseDatos
    .select({
      productoId: presentacionesProducto.productoId,
      total: count(),
    })
    .from(presentacionesProducto)
    .where(
      and(
        inArray(presentacionesProducto.productoId, ids),
        eq(presentacionesProducto.activo, true),
      ),
    )
    .groupBy(presentacionesProducto.productoId)

  const totalPorProducto = new Map<string, number>()

  for (const filaConteo of filasConteo) {
    totalPorProducto.set(filaConteo.productoId, filaConteo.total)
  }

  return filas.map((fila) => ({
    ...fila,
    totalPresentaciones: totalPorProducto.get(fila.id) ?? 0,
  }))
}

export async function listarProductos(
  opciones: OpcionesListadoProductos = {},
): Promise<ResultadoListado<ProductoConPresentaciones>> {
  const busqueda = opciones.busqueda?.trim() ?? ''
  const idsBusqueda =
    busqueda !== '' ? await idsCoincidenConBusqueda(busqueda) : undefined

  const condiciones: SQL[] = []

  if (!opciones.mostrarInactivos) {
    condiciones.push(eq(productos.activo, true))
  }

  if (opciones.filtroRequiereReceta !== undefined && opciones.filtroRequiereReceta !== null) {
    condiciones.push(eq(productos.requiereReceta, opciones.filtroRequiereReceta))
  }

  if (
    opciones.filtroControlEspecial !== undefined &&
    opciones.filtroControlEspecial !== null
  ) {
    condiciones.push(eq(productos.controlEspecial, opciones.filtroControlEspecial))
  }

  if (opciones.filtroEsServicio !== undefined && opciones.filtroEsServicio !== null) {
    condiciones.push(eq(productos.esServicio, opciones.filtroEsServicio))
  }

  if (opciones.categoriaId) {
    condiciones.push(eq(productos.categoriaId, opciones.categoriaId))
  }

  if (opciones.laboratorioId) {
    condiciones.push(eq(productos.laboratorioId, opciones.laboratorioId))
  }

  if (idsBusqueda) {
    condiciones.push(inArray(productos.id, idsBusqueda))
  }

  const condicion = condiciones.length > 0 ? and(...condiciones) : undefined
  const pagina = Math.max(1, Math.trunc(opciones.pagina ?? 1))
  const porPagina = Math.min(
    POR_PAGINA_MAXIMA,
    Math.max(1, Math.trunc(opciones.porPagina ?? POR_PAGINA_POR_DEFECTO)),
  )
  const orden =
    opciones.orden === 'desc' ? desc(productos.nombre) : asc(productos.nombre)

  const [totalResultado, filas] = await Promise.all([
    baseDatos.select({ total: count() }).from(productos).where(condicion),
    baseDatos
      .select()
      .from(productos)
      .where(condicion)
      .orderBy(orden)
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
  ])

  const total = totalResultado[0]?.total ?? 0
  const filasConPresentaciones = await conConteoPresentaciones(filas)

  return {
    filas: filasConPresentaciones,
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  }
}

export async function obtenerProducto(
  id: string,
): Promise<ProductoDetalle> {
  const [producto] = await baseDatos
    .select()
    .from(productos)
    .where(eq(productos.id, id))
    .limit(1)

  if (!producto) {
    throw new Error('El producto no existe.')
  }

  const filasPresentaciones = await baseDatos
    .select()
    .from(presentacionesProducto)
    .where(eq(presentacionesProducto.productoId, id))

  const filasRelacion = await baseDatos
    .select({
      productoId: productosComponentes.productoId,
      componenteId: productosComponentes.componenteId,
    })
    .from(productosComponentes)
    .where(eq(productosComponentes.productoId, id))

  const idsComponentes = filasRelacion.map((fila) => fila.componenteId)
  const componentesPorId = new Map<string, Componente>()

  if (idsComponentes.length > 0) {
    const filasComponentes = await baseDatos
      .select()
      .from(componentes)
      .where(inArray(componentes.id, idsComponentes))

    for (const componente of filasComponentes) {
      componentesPorId.set(componente.id, componente)
    }
  }

  const componentesSeleccionados = idsComponentes
    .map((id) => componentesPorId.get(id))
    .filter((componente): componente is Componente => componente !== undefined)

  return {
    ...producto,
    presentaciones: filasPresentaciones,
    componentes: componentesSeleccionados,
  }
}

export async function crearProducto(datos: DatosProducto): Promise<Producto> {
  if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') {
    throw new Error('El nombre es obligatorio.')
  }

  const codigo = normalizarTextoOpcional(datos.codigo)

  if (codigo !== null) {
    if (codigo.length > MAXIMO_LONGITUD_CODIGO) {
      throw new Error('El código debe tener máximo 50 caracteres.')
    }
    await verificarCodigoDuplicado(codigo)
  }

  const categoriaId = normalizarTextoOpcional(datos.categoriaId)

  if (categoriaId !== null) {
    await verificarCategoriaActiva(categoriaId)
  }

  const laboratorioId = normalizarTextoOpcional(datos.laboratorioId)

  if (laboratorioId !== null) {
    await verificarLaboratorioActivo(laboratorioId)
  }

  const ahora = new Date()
  const [fila] = await baseDatos
    .insert(productos)
    .values({
      id: randomUUID(),
      nombre: datos.nombre.trim(),
      descripcion: normalizarTextoOpcional(datos.descripcion),
      codigo,
      requiereReceta: datos.requiereReceta,
      controlEspecial: datos.controlEspecial,
      esServicio: datos.esServicio,
      activo: datos.activo ?? true,
      categoriaId,
      laboratorioId,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .returning()

  if (!fila) {
    throw new Error('No se pudo crear el producto.')
  }

  return fila
}

export async function actualizarProducto(
  id: string,
  datos: DatosProducto,
): Promise<Producto> {
  const [productoActual] = await baseDatos
    .select()
    .from(productos)
    .where(eq(productos.id, id))
    .limit(1)

  if (!productoActual) {
    throw new Error('El producto no existe.')
  }

  if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') {
    throw new Error('El nombre es obligatorio.')
  }

  const codigo = normalizarTextoOpcional(datos.codigo)

  if (codigo !== null) {
    if (codigo.length > MAXIMO_LONGITUD_CODIGO) {
      throw new Error('El código debe tener máximo 50 caracteres.')
    }
    await verificarCodigoDuplicado(codigo, id)
  }

  const categoriaId = normalizarTextoOpcional(datos.categoriaId)

  if (categoriaId !== null) {
    await verificarCategoriaActiva(categoriaId)
  }

  const laboratorioId = normalizarTextoOpcional(datos.laboratorioId)

  if (laboratorioId !== null) {
    await verificarLaboratorioActivo(laboratorioId)
  }

  const [fila] = await baseDatos
    .update(productos)
    .set({
      nombre: datos.nombre.trim(),
      descripcion: normalizarTextoOpcional(datos.descripcion),
      codigo,
      requiereReceta: datos.requiereReceta,
      controlEspecial: datos.controlEspecial,
      esServicio: datos.esServicio,
      activo: datos.activo ?? true,
      categoriaId,
      laboratorioId,
      updatedAt: new Date(),
    })
    .where(eq(productos.id, id))
    .returning()

  if (!fila) {
    throw new Error('El producto no existe.')
  }

  return fila
}

export async function alternarActivo(
  id: string,
  activo?: boolean,
): Promise<Producto> {
  const [productoActual] = await baseDatos
    .select()
    .from(productos)
    .where(eq(productos.id, id))
    .limit(1)

  if (!productoActual) {
    throw new Error('El producto no existe.')
  }

  const nuevoEstado = activo ?? !productoActual.activo

  const [fila] = await baseDatos
    .update(productos)
    .set({ activo: nuevoEstado, updatedAt: new Date() })
    .where(eq(productos.id, id))
    .returning()

  if (!fila) {
    throw new Error('El producto no existe.')
  }

  return fila
}

export async function listarComponentesSeleccionados(
  productoId: string,
): Promise<Componente[]> {
  const filasIds = await baseDatos
    .select({ id: productosComponentes.componenteId })
    .from(productosComponentes)
    .where(eq(productosComponentes.productoId, productoId))

  if (filasIds.length === 0) {
    return []
  }

  const ids = filasIds.map((fila) => fila.id)
  const filas = await baseDatos
    .select()
    .from(componentes)
    .where(inArray(componentes.id, ids))

  return filas
}

export async function guardarComponentes(
  productoId: string,
  componenteIds: string[],
): Promise<Componente[]> {
  const [producto] = await baseDatos
    .select({ id: productos.id })
    .from(productos)
    .where(eq(productos.id, productoId))
    .limit(1)

  if (!producto) {
    throw new Error('El producto no existe.')
  }

  const ids = [...new Set(componenteIds.map((id) => id.trim()).filter((id) => id !== ''))]

  if (ids.length > 0) {
    const filasActivas = await baseDatos
      .select({ id: componentes.id })
      .from(componentes)
      .where(and(inArray(componentes.id, ids), eq(componentes.activo, true)))

    if (filasActivas.length !== ids.length) {
      throw new Error('Algún componente no existe o no está activo.')
    }
  }

  await baseDatos.transaction(async (tx) => {
    await tx
      .delete(productosComponentes)
      .where(eq(productosComponentes.productoId, productoId))

    if (ids.length > 0) {
      await tx.insert(productosComponentes).values(
        ids.map((componenteId) => ({
          productoId,
          componenteId,
          createdAt: new Date(),
        })),
      )
    }
  })

  return listarComponentesSeleccionados(productoId)
}

export type ResultadoBusquedaProducto = {
  productoId: string
  nombre: string
  codigo: string | null
  presentacionId: string | null
  codigoBarras: string | null
  precioVenta: number | null
}

export async function buscarProductos(
  texto: string,
  opciones: { limite?: number } = {},
): Promise<ResultadoBusquedaProducto[]> {
  const termino = texto.trim()

  if (termino === '') {
    return []
  }

  const patron = escaparPatronBusqueda(termino)
  const limite = Math.min(50, Math.max(1, Math.trunc(opciones.limite ?? 20)))

  return baseDatos
    .select({
      productoId: productos.id,
      nombre: productos.nombre,
      codigo: productos.codigo,
      presentacionId: presentacionesProducto.id,
      codigoBarras: presentacionesProducto.codigoBarras,
      precioVenta: presentacionesProducto.precioVenta,
    })
    .from(productos)
    .leftJoin(
      presentacionesProducto,
      and(
        eq(presentacionesProducto.productoId, productos.id),
        eq(presentacionesProducto.activo, true),
      ),
    )
    .where(
      and(
        eq(productos.activo, true),
        or(
          ilike(productos.nombre, patron),
          ilike(productos.codigo, patron),
          ilike(presentacionesProducto.codigoBarras, patron),
        ),
      ),
    )
    .orderBy(asc(productos.nombre), asc(presentacionesProducto.id))
    .limit(limite)
}
