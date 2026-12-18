import { and, asc, eq, gt, gte, ilike, inArray, lt, ne, or, sql, type SQL } from 'drizzle-orm'
import { condicionBusquedaFuzzy, condicionBusquedaFuzzyVariasColumnas, normalizarTerminoBusqueda } from './busqueda.js'
import {
  categorias,
  componentes,
  inventarios,
  laboratorios,
  lotes,
  presentacionesProducto,
  productos,
  productosComponentes,
  tiposPresentacion,
  unidadesMedida,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type PresentacionPOS = {
  id: string
  productoId: string
  nombre: string
  codigoBarras: string | null
  precioVenta: number
  precioCosto: number | null
  stockMinimo: number
  stockDisponible: number
  stockVencido: number
  activo: boolean
  tipoPresentacion: string
  abreviaturaTipoPresentacion: string
  unidadMedida: string
  abreviaturaUnidadMedida: string
}

export type ProductoPOS = {
  id: string
  nombre: string
  codigo: string | null
  descripcion: string | null
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  activo: boolean
  categoriaId: string | null
  categoriaNombre: string | null
  categoriaActiva: boolean | null
  laboratorioId: string | null
  laboratorioNombre: string | null
  laboratorioActivo: boolean | null
  componentes: string[]
  presentaciones: PresentacionPOS[]
}

type FilaProductoPOS = {
  productoId: string
  productoNombre: string
  productoCodigo: string | null
  productoDescripcion: string | null
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  productoActivo: boolean
  categoriaId: string | null
  categoriaNombre: string | null
  categoriaActiva: boolean | null
  laboratorioId: string | null
  laboratorioNombre: string | null
  laboratorioActivo: boolean | null
  presentacionId: string | null
  codigoBarras: string | null
  precioVenta: number | null
  precioCosto: number | null
  stockMinimo: number | null
  presentacionActiva: boolean | null
  tipoPresentacion: string | null
  abreviaturaTipoPresentacion: string | null
  unidadMedida: string | null
  abreviaturaUnidadMedida: string | null
}

function normalizarBusqueda(busqueda: string | undefined): string {
  return busqueda?.trim() ?? ''
}

function mapearPresentacion(
  fila: FilaProductoPOS,
  stockPorPresentacion: Map<string, number> = new Map(),
  stockVencidoPorPresentacion: Map<string, number> = new Map(),
): PresentacionPOS | null {
  if (
    !fila.presentacionId ||
    !fila.presentacionActiva ||
    fila.precioVenta === null ||
    fila.stockMinimo === null ||
    !fila.tipoPresentacion ||
    !fila.abreviaturaTipoPresentacion ||
    !fila.unidadMedida ||
    !fila.abreviaturaUnidadMedida
  ) {
    return null
  }

  return {
    id: fila.presentacionId,
    productoId: fila.productoId,
    nombre: `${fila.tipoPresentacion} ${fila.abreviaturaUnidadMedida}`.trim(),
    codigoBarras: fila.codigoBarras,
    precioVenta: fila.precioVenta,
    precioCosto: fila.precioCosto,
    stockMinimo: fila.stockMinimo,
    stockDisponible: stockPorPresentacion.get(fila.presentacionId) ?? 0,
    stockVencido: stockVencidoPorPresentacion.get(fila.presentacionId) ?? 0,
    activo: fila.presentacionActiva,
    tipoPresentacion: fila.tipoPresentacion,
    abreviaturaTipoPresentacion: fila.abreviaturaTipoPresentacion,
    unidadMedida: fila.unidadMedida,
    abreviaturaUnidadMedida: fila.abreviaturaUnidadMedida,
  }
}

function agruparProductos(
  filas: FilaProductoPOS[],
  stockPorPresentacion: Map<string, number> = new Map(),
  componentesPorProducto: Map<string, string[]> = new Map(),
  stockVencidoPorPresentacion: Map<string, number> = new Map(),
  presentacionesOcultas: Set<string> = new Set(),
): ProductoPOS[] {
  const productosPorId = new Map<string, ProductoPOS>()

  for (const fila of filas) {
    if (fila.presentacionId && presentacionesOcultas.has(fila.presentacionId)) {
      continue
    }

    const existente = productosPorId.get(fila.productoId)

    if (!existente) {
      productosPorId.set(fila.productoId, {
        id: fila.productoId,
        nombre: fila.productoNombre,
        codigo: fila.productoCodigo,
        descripcion: fila.productoDescripcion,
        requiereReceta: fila.requiereReceta,
        controlEspecial: fila.controlEspecial,
        esServicio: fila.esServicio,
        activo: fila.productoActivo,
        categoriaId: fila.categoriaId,
        categoriaNombre: fila.categoriaNombre,
        categoriaActiva: fila.categoriaActiva,
        laboratorioId: fila.laboratorioId,
        laboratorioNombre: fila.laboratorioNombre,
        laboratorioActivo: fila.laboratorioActivo,
        componentes: componentesPorProducto.get(fila.productoId) ?? [],
        presentaciones: [],
      })
    }

    const producto = productosPorId.get(fila.productoId)
    const presentacion = mapearPresentacion(fila, stockPorPresentacion, stockVencidoPorPresentacion)

    if (producto && presentacion && !producto.presentaciones.some((p) => p.id === presentacion.id)) {
      producto.presentaciones.push(presentacion)
    }
  }

  return [...productosPorId.values()]
}

async function obtenerComponentesPorProducto(idsProductos: string[]): Promise<Map<string, string[]>> {
  const componentesPorProducto = new Map<string, string[]>()
  if (idsProductos.length === 0) return componentesPorProducto

  const filas = await baseDatos
    .select({
      productoId: productosComponentes.productoId,
      nombreComponente: componentes.nombre,
    })
    .from(productosComponentes)
    .innerJoin(componentes, eq(componentes.id, productosComponentes.componenteId))
    .where(and(inArray(productosComponentes.productoId, idsProductos), eq(componentes.activo, true)))
    .orderBy(asc(componentes.nombre))

  for (const fila of filas) {
    const lista = componentesPorProducto.get(fila.productoId) ?? []
    if (!lista.includes(fila.nombreComponente)) lista.push(fila.nombreComponente)
    componentesPorProducto.set(fila.productoId, lista)
  }

  return componentesPorProducto
}

async function obtenerStockPorPresentacion(idsPresentaciones: string[]): Promise<{
  stockVendiblePorPresentacion: Map<string, number>
  stockVencidoPorPresentacion: Map<string, number>
  presentacionesOcultas: Set<string>
}> {
  const stockVendiblePorPresentacion = new Map<string, number>()
  const stockVencidoPorPresentacion = new Map<string, number>()
  const presentacionesOcultas = new Set<string>()
  if (idsPresentaciones.length === 0) {
    return {
      stockVendiblePorPresentacion,
      stockVencidoPorPresentacion,
      presentacionesOcultas,
    }
  }

  const ahora = new Date()
  const cantidadVendible = sql<number>`coalesce(sum(least(${inventarios.cantidad}, ${lotes.cantidadDisponible})), 0)`

  const filasVendibles = await baseDatos
    .select({
      presentacionId: inventarios.presentacionId,
      stock: cantidadVendible,
    })
    .from(inventarios)
    .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
    .where(
      and(
        inArray(inventarios.presentacionId, idsPresentaciones),
        eq(inventarios.activo, true),
        eq(lotes.activo, true),
        eq(lotes.estado, 'DISPONIBLE'),
        gt(inventarios.cantidad, 0),
        gt(lotes.cantidadDisponible, 0),
        gte(lotes.fechaVencimiento, ahora),
      ),
    )
    .groupBy(inventarios.presentacionId)

  for (const fila of filasVendibles) {
    stockVendiblePorPresentacion.set(fila.presentacionId, Number(fila.stock ?? 0))
  }

  const filasVencidas = await baseDatos
    .select({
      presentacionId: inventarios.presentacionId,
      stock: cantidadVendible,
    })
    .from(inventarios)
    .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
    .where(
      and(
        inArray(inventarios.presentacionId, idsPresentaciones),
        eq(inventarios.activo, true),
        eq(lotes.activo, true),
        ne(lotes.estado, 'RETIRADO'),
        gt(inventarios.cantidad, 0),
        gt(lotes.cantidadDisponible, 0),
        lt(lotes.fechaVencimiento, ahora),
      ),
    )
    .groupBy(inventarios.presentacionId)

  for (const fila of filasVencidas) {
    stockVencidoPorPresentacion.set(fila.presentacionId, Number(fila.stock ?? 0))
  }

  const filasPorEstado = await baseDatos
    .select({
      presentacionId: inventarios.presentacionId,
      estado: lotes.estado,
    })
    .from(inventarios)
    .innerJoin(lotes, eq(lotes.id, inventarios.loteId))
    .where(
      and(
        inArray(inventarios.presentacionId, idsPresentaciones),
        eq(inventarios.activo, true),
        eq(lotes.activo, true),
        gt(inventarios.cantidad, 0),
        gt(lotes.cantidadDisponible, 0),
      ),
    )
    .groupBy(inventarios.presentacionId, lotes.estado)

  const presentacionesConStockNoRetirado = new Set<string>()
  const presentacionesConStockRetirado = new Set<string>()

  for (const fila of filasPorEstado) {
    if (fila.estado === 'RETIRADO') {
      presentacionesConStockRetirado.add(fila.presentacionId)
    } else {
      presentacionesConStockNoRetirado.add(fila.presentacionId)
    }
  }

  for (const presentacionId of presentacionesConStockRetirado) {
    if (!presentacionesConStockNoRetirado.has(presentacionId)) {
      presentacionesOcultas.add(presentacionId)
    }
  }

  return {
    stockVendiblePorPresentacion,
    stockVencidoPorPresentacion,
    presentacionesOcultas,
  }
}

async function consultarProductosPOS(condicion: SQL | undefined, limite: number): Promise<ProductoPOS[]> {
  const filas = await baseDatos
    .select({
      productoId: productos.id,
      productoNombre: productos.nombre,
      productoCodigo: productos.codigo,
      productoDescripcion: productos.descripcion,
      requiereReceta: productos.requiereReceta,
      controlEspecial: productos.controlEspecial,
      esServicio: productos.esServicio,
      productoActivo: productos.activo,
      categoriaId: categorias.id,
      categoriaNombre: categorias.nombre,
      categoriaActiva: categorias.activo,
      laboratorioId: laboratorios.id,
      laboratorioNombre: laboratorios.nombre,
      laboratorioActivo: laboratorios.activo,
      presentacionId: presentacionesProducto.id,
      codigoBarras: presentacionesProducto.codigoBarras,
      precioVenta: presentacionesProducto.precioVenta,
      precioCosto: presentacionesProducto.precioCosto,
      stockMinimo: presentacionesProducto.stockMinimo,
      presentacionActiva: presentacionesProducto.activo,
      tipoPresentacion: tiposPresentacion.nombre,
      abreviaturaTipoPresentacion: tiposPresentacion.abreviatura,
      unidadMedida: unidadesMedida.nombre,
      abreviaturaUnidadMedida: unidadesMedida.abreviatura,
    })
    .from(productos)
    .leftJoin(categorias, eq(categorias.id, productos.categoriaId))
    .leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
    .leftJoin(
      presentacionesProducto,
      and(
        eq(presentacionesProducto.productoId, productos.id),
        eq(presentacionesProducto.activo, true),
      ),
    )
    .leftJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
    .leftJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
    .where(condicion)
    .orderBy(asc(productos.nombre), asc(tiposPresentacion.nombre))
    .limit(limite)

  const idsPresentaciones = [...new Set(filas.map((fila) => fila.presentacionId).filter((id): id is string => !!id))]
  const idsProductos = [...new Set(filas.map((fila) => fila.productoId))]
  const {
    stockVendiblePorPresentacion,
    stockVencidoPorPresentacion,
    presentacionesOcultas,
  } = await obtenerStockPorPresentacion(idsPresentaciones)

  const componentesPorProducto = await obtenerComponentesPorProducto(idsProductos)
  return agruparProductos(
    filas,
    stockVendiblePorPresentacion,
    componentesPorProducto,
    stockVencidoPorPresentacion,
    presentacionesOcultas,
  )
}

export async function buscarProductosPOS(
  busqueda: string,
  opciones: { limite?: number } = {},
): Promise<ProductoPOS[]> {
  const termino = normalizarBusqueda(busqueda)
  const limite = Math.min(100, Math.max(1, Math.trunc(opciones.limite ?? 30)))

  const condiciones: SQL[] = [eq(productos.activo, true)]

  if (termino !== '') {
        const terminoPreparado = normalizarTerminoBusqueda(termino)
    const patronCodigoBarras = `%${terminoPreparado}%`
    const condicionNombreCodigo = condicionBusquedaFuzzyVariasColumnas([productos.nombre, productos.codigo], termino)
    const condicionCategoria = condicionBusquedaFuzzy(categorias.nombre, termino)
    const condicionLaboratorio = condicionBusquedaFuzzy(laboratorios.nombre, termino)
    const idsCoincidentes = await baseDatos
      .select({ id: productos.id })
      .from(productos)
      .leftJoin(categorias, eq(categorias.id, productos.categoriaId))
      .leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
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
            condicionNombreCodigo,
            ilike(presentacionesProducto.codigoBarras, patronCodigoBarras),
            condicionCategoria,
            condicionLaboratorio,
          ),
        ),
      )

    const ids = [...new Set(idsCoincidentes.map((fila) => fila.id))]

    if (ids.length === 0) {
      return []
    }

    condiciones.push(inArray(productos.id, ids))  }

  return consultarProductosPOS(and(...condiciones), limite)
}

export async function obtenerPresentaciones(productoId: string): Promise<PresentacionPOS[]> {
  if (typeof productoId !== 'string' || productoId.trim() === '') {
    throw new Error('El producto es obligatorio.')
  }

  const filas = await baseDatos
    .select({
      productoId: productos.id,
      productoNombre: productos.nombre,
      productoCodigo: productos.codigo,
      productoDescripcion: productos.descripcion,
      requiereReceta: productos.requiereReceta,
      controlEspecial: productos.controlEspecial,
      esServicio: productos.esServicio,
      productoActivo: productos.activo,
      categoriaId: categorias.id,
      categoriaNombre: categorias.nombre,
      categoriaActiva: categorias.activo,
      laboratorioId: laboratorios.id,
      laboratorioNombre: laboratorios.nombre,
      laboratorioActivo: laboratorios.activo,
      presentacionId: presentacionesProducto.id,
      codigoBarras: presentacionesProducto.codigoBarras,
      precioVenta: presentacionesProducto.precioVenta,
      precioCosto: presentacionesProducto.precioCosto,
      stockMinimo: presentacionesProducto.stockMinimo,
      presentacionActiva: presentacionesProducto.activo,
      tipoPresentacion: tiposPresentacion.nombre,
      abreviaturaTipoPresentacion: tiposPresentacion.abreviatura,
      unidadMedida: unidadesMedida.nombre,
      abreviaturaUnidadMedida: unidadesMedida.abreviatura,
    })
    .from(productos)
    .leftJoin(categorias, eq(categorias.id, productos.categoriaId))
    .leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
    .innerJoin(
      presentacionesProducto,
      and(
        eq(presentacionesProducto.productoId, productos.id),
        eq(presentacionesProducto.activo, true),
      ),
    )
    .innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
    .innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
    .where(and(eq(productos.id, productoId), eq(productos.activo, true)))
    .orderBy(asc(tiposPresentacion.nombre), asc(unidadesMedida.nombre))

  const idsPresentaciones = [...new Set(filas.map((fila) => fila.presentacionId).filter((id): id is string => !!id))]
  const idsProductos = [...new Set(filas.map((fila) => fila.productoId))]
  const {
    stockVendiblePorPresentacion,
    stockVencidoPorPresentacion,
    presentacionesOcultas,
  } = await obtenerStockPorPresentacion(idsPresentaciones)

  const componentesPorProducto = await obtenerComponentesPorProducto(idsProductos)
  return agruparProductos(
    filas,
    stockVendiblePorPresentacion,
    componentesPorProducto,
    stockVencidoPorPresentacion,
    presentacionesOcultas,
  ).flatMap((producto) => producto.presentaciones)
}

export async function obtenerPrecio(presentacionId: string): Promise<{
  presentacionId: string
  productoId: string
  precioVenta: number
  esServicio: boolean
  productoActivo: boolean
  presentacionActiva: boolean
}> {
  if (typeof presentacionId !== 'string' || presentacionId.trim() === '') {
    throw new Error('La presentación es obligatoria.')
  }

  const [fila] = await baseDatos
    .select({
      presentacionId: presentacionesProducto.id,
      productoId: productos.id,
      precioVenta: presentacionesProducto.precioVenta,
      esServicio: productos.esServicio,
      productoActivo: productos.activo,
      presentacionActiva: presentacionesProducto.activo,
    })
    .from(presentacionesProducto)
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .where(eq(presentacionesProducto.id, presentacionId))
    .limit(1)

  if (!fila) {
    throw new Error('La presentación no existe.')
  }

  return fila
}

