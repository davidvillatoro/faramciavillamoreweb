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
import { normalizarTexto, normalizarTextoOpcional } from '#lib/texto.js'
import { condicionBusquedaFuzzy, condicionBusquedaFuzzyVariasColumnas, normalizarTerminoBusqueda, ordenSimilitudBusqueda } from './busqueda.js'
import {
  categorias,
  componentes,
  inventarios,
  laboratorios,
  lotes,
  productos,
  productosComponentes,
  presentacionesProducto,
} from '../../schema.js'
import { baseDatos } from './db.js'
import {
  sincronizarCantidadesLote,
  type Transaccion,
} from './inventario.js'
import {
  verificarCodigoBarrasDuplicado,
  verificarTipoPresentacionActiva,
  verificarUnidadMedidaActiva,
  type EjecutorConsulta,
} from './presentaciones.js'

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

function leerTextoOpcional(
  valor: string | null | undefined,
): string | null {
  if (valor === null || valor === undefined) return null

  const texto = valor.trim()
  return texto === '' ? null : texto
}

async function verificarCategoriaActiva(
  ejecutor: EjecutorConsulta,
  id: string,
): Promise<void> {
  const [fila] = await ejecutor
    .select()
    .from(categorias)
    .where(eq(categorias.id, id))
    .limit(1)

  if (!fila || !fila.activo) {
    throw new Error('La categoría no existe o no está activa.')
  }
}

async function verificarLaboratorioActivo(
  ejecutor: EjecutorConsulta,
  id: string,
): Promise<void> {
  const [fila] = await ejecutor
    .select()
    .from(laboratorios)
    .where(eq(laboratorios.id, id))
    .limit(1)

  if (!fila || !fila.activo) {
    throw new Error('El laboratorio no existe o no está activo.')
  }
}

async function verificarCodigoDuplicado(
  ejecutor: EjecutorConsulta,
  codigo: string,
  idExcluido?: string,
): Promise<void> {
  const [existente] = await ejecutor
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
  const ids = new Set<string>()
  const terminoPreparado = normalizarTerminoBusqueda(termino)
  if (terminoPreparado === '') return []

  const condicionProducto = condicionBusquedaFuzzyVariasColumnas([productos.nombre, productos.codigo], termino)
  if (condicionProducto) {
    const filasNombre = await baseDatos
      .select({ id: productos.id })
      .from(productos)
      .where(condicionProducto)
    for (const fila of filasNombre) ids.add(fila.id)
  }

  const condicionComponente = condicionBusquedaFuzzy(componentes.nombre, termino)
  if (condicionComponente) {
    const filasComponentes = await baseDatos
      .select({ productoId: productosComponentes.productoId })
      .from(productosComponentes)
      .innerJoin(componentes, eq(componentes.id, productosComponentes.componenteId))
      .where(condicionComponente)
    for (const fila of filasComponentes) ids.add(fila.productoId)
  }

  const condicionCategoria = condicionBusquedaFuzzy(categorias.nombre, termino)
  if (condicionCategoria) {
    const filasCategorias = await baseDatos
      .select({ id: productos.id })
      .from(productos)
      .innerJoin(categorias, eq(categorias.id, productos.categoriaId))
      .where(condicionCategoria)
    for (const fila of filasCategorias) ids.add(fila.id)
  }

  const condicionLaboratorio = condicionBusquedaFuzzy(laboratorios.nombre, termino)
  if (condicionLaboratorio) {
    const filasLaboratorios = await baseDatos
      .select({ id: productos.id })
      .from(productos)
      .innerJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
      .where(condicionLaboratorio)
    for (const fila of filasLaboratorios) ids.add(fila.id)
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
  const ordenNombre =
    opciones.orden === 'desc' ? desc(productos.nombre) : asc(productos.nombre)
  const orden = busqueda !== ''
    ? [ordenSimilitudBusqueda(productos.nombre, busqueda), ordenNombre]
    : [ordenNombre]

  const [totalResultado, filas] = await Promise.all([
    baseDatos.select({ total: count() }).from(productos).where(condicion),
    baseDatos
      .select()
      .from(productos)
      .where(condicion)
      .orderBy(...orden)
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

  const codigo = leerTextoOpcional(datos.codigo)

  if (codigo !== null) {
    if (codigo.length > MAXIMO_LONGITUD_CODIGO) {
      throw new Error('El código debe tener máximo 50 caracteres.')
    }
    await verificarCodigoDuplicado(baseDatos, codigo)
  }

  const categoriaId = leerTextoOpcional(datos.categoriaId)

  if (categoriaId !== null) {
    await verificarCategoriaActiva(baseDatos, categoriaId)
  }

  const laboratorioId = leerTextoOpcional(datos.laboratorioId)

  if (laboratorioId !== null) {
    await verificarLaboratorioActivo(baseDatos, laboratorioId)
  }

  const ahora = new Date()
  const [fila] = await baseDatos
    .insert(productos)
    .values({
      id: randomUUID(),
      nombre: normalizarTexto(datos.nombre),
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

  const codigo = leerTextoOpcional(datos.codigo)

  if (codigo !== null) {
    if (codigo.length > MAXIMO_LONGITUD_CODIGO) {
      throw new Error('El código debe tener máximo 50 caracteres.')
    }
    await verificarCodigoDuplicado(baseDatos, codigo, id)
  }

  const categoriaId = leerTextoOpcional(datos.categoriaId)

  if (categoriaId !== null) {
    await verificarCategoriaActiva(baseDatos, categoriaId)
  }

  const laboratorioId = leerTextoOpcional(datos.laboratorioId)

  if (laboratorioId !== null) {
    await verificarLaboratorioActivo(baseDatos, laboratorioId)
  }

  const [fila] = await baseDatos
    .update(productos)
    .set({
      nombre: normalizarTexto(datos.nombre),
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

    const limite = Math.min(50, Math.max(1, Math.trunc(opciones.limite ?? 20)))
  const condicionNombreCodigo = condicionBusquedaFuzzyVariasColumnas([productos.nombre, productos.codigo], termino)
  const terminoPreparado = normalizarTerminoBusqueda(termino)
  const patronCodigoBarras = `%${terminoPreparado}%`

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
          condicionNombreCodigo,
          ilike(presentacionesProducto.codigoBarras, patronCodigoBarras),
        ),
      ),
    )
    .orderBy(ordenSimilitudBusqueda(productos.nombre, termino), asc(productos.nombre), asc(presentacionesProducto.precioVenta))
    .limit(limite)
}

export type DatosLoteNuevo = {
  numero: string
  fechaVencimiento: Date
  cantidad: number
  precioCostoUnitario: number | null
  ubicacion: string | null
  ordenFefo: number
}

export type DatosPresentacionCompleta = {
  id?: string | null
  activo?: boolean
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: number
  precioCosto: number | null
  margenPorcentaje: number | null
  codigoBarras: string | null
  stockMinimo: number
  lotesNuevos: DatosLoteNuevo[]
}

export type DatosProductoCompleto = {
  nombre: string
  descripcion?: string | null
  codigo?: string | null
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  categoriaId?: string | null
  laboratorioId?: string | null
  componenteIds?: string[]
  presentaciones: DatosPresentacionCompleta[]
}

function validarPresentacionCompleta(datos: DatosPresentacionCompleta): void {
  if (typeof datos.tipoPresentacionId !== 'string' || datos.tipoPresentacionId.trim() === '') {
    throw new Error('El tipo de presentación es obligatorio.')
  }

  if (typeof datos.unidadMedidaId !== 'string' || datos.unidadMedidaId.trim() === '') {
    throw new Error('La unidad de medida es obligatoria.')
  }

  if (!Number.isFinite(datos.precioVenta) || datos.precioVenta <= 0) {
    throw new Error('El precio de venta debe ser mayor que 0.')
  }

  if (datos.precioCosto !== null && (!Number.isFinite(datos.precioCosto) || datos.precioCosto < 0)) {
    throw new Error('El precio de costo debe ser mayor o igual a 0.')
  }

  if (
    datos.margenPorcentaje !== null &&
    (!Number.isFinite(datos.margenPorcentaje) || datos.margenPorcentaje < -100)
  ) {
    throw new Error('El margen porcentual debe ser mayor o igual a -100.')
  }

  if (!Number.isInteger(datos.stockMinimo) || datos.stockMinimo < 0) {
    throw new Error('El stock mínimo debe ser un entero mayor o igual a 0.')
  }

  if (datos.codigoBarras !== null && datos.codigoBarras.length > 50) {
    throw new Error('El código de barras debe tener máximo 50 caracteres.')
  }
}

function validarLoteNuevo(datos: DatosLoteNuevo, fechaRecepcion: Date): void {
  if (typeof datos.numero !== 'string' || datos.numero.trim() === '') {
    throw new Error('El número de lote es obligatorio.')
  }

  if (!(datos.fechaVencimiento instanceof Date) || Number.isNaN(datos.fechaVencimiento.getTime())) {
    throw new Error('La fecha de vencimiento no es válida.')
  }

  if (datos.fechaVencimiento <= fechaRecepcion) {
    throw new Error('La fecha de vencimiento debe ser posterior a la fecha de recepción.')
  }

  if (!Number.isInteger(datos.cantidad) || datos.cantidad <= 0) {
    throw new Error('La cantidad del lote debe ser un entero mayor que 0.')
  }

  if (
    datos.precioCostoUnitario !== null &&
    (!Number.isFinite(datos.precioCostoUnitario) || datos.precioCostoUnitario < 0)
  ) {
    throw new Error('El costo unitario debe ser mayor o igual a 0.')
  }

  if (!Number.isInteger(datos.ordenFefo) || datos.ordenFefo < 0) {
    throw new Error('El orden FEFO debe ser un entero mayor o igual a 0.')
  }
}

export async function crearProductoCompleto(
  datos: DatosProductoCompleto,
): Promise<Producto> {
  if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') {
    throw new Error('El nombre es obligatorio.')
  }

  const codigo = leerTextoOpcional(datos.codigo)

  if (codigo !== null && codigo.length > MAXIMO_LONGITUD_CODIGO) {
    throw new Error('El código debe tener máximo 50 caracteres.')
  }

  const categoriaId = leerTextoOpcional(datos.categoriaId)
  const laboratorioId = leerTextoOpcional(datos.laboratorioId)
  const presentaciones = datos.presentaciones ?? []
  const ahora = new Date()

  return baseDatos.transaction(async (tx) => {
    if (categoriaId !== null) {
      await verificarCategoriaActiva(tx, categoriaId)
    }

    if (laboratorioId !== null) {
      await verificarLaboratorioActivo(tx, laboratorioId)
    }

    if (codigo !== null) {
      await verificarCodigoDuplicado(tx, codigo)
    }

    const [producto] = await tx
      .insert(productos)
      .values({
        id: randomUUID(),
        nombre: normalizarTexto(datos.nombre),
        descripcion: normalizarTextoOpcional(datos.descripcion),
        codigo,
        requiereReceta: datos.requiereReceta,
        controlEspecial: datos.controlEspecial,
        esServicio: datos.esServicio,
        activo: true,
        categoriaId,
        laboratorioId,
        createdAt: ahora,
        updatedAt: ahora,
      })
      .returning()

    if (!producto) {
      throw new Error('No se pudo crear el producto.')
    }

    const codigosBarras = new Set<string>()

    for (const presentacion of presentaciones) {
      validarPresentacionCompleta(presentacion)

      const codigoBarras = leerTextoOpcional(presentacion.codigoBarras)

      if (codigoBarras !== null) {
        if (codigosBarras.has(codigoBarras)) {
          throw new Error('El código de barras está repetido entre presentaciones.')
        }

        codigosBarras.add(codigoBarras)
        await verificarCodigoBarrasDuplicado(tx, codigoBarras)
      }

      await verificarTipoPresentacionActiva(tx, presentacion.tipoPresentacionId)
      await verificarUnidadMedidaActiva(tx, presentacion.unidadMedidaId)

      const [fila] = await tx
        .insert(presentacionesProducto)
        .values({
          id: randomUUID(),
          productoId: producto.id,
          tipoPresentacionId: presentacion.tipoPresentacionId,
          unidadMedidaId: presentacion.unidadMedidaId,
          precioVenta: presentacion.precioVenta,
          precioCosto: presentacion.precioCosto,
          codigoBarras,
          margenPorcentaje: presentacion.margenPorcentaje,
          stockMinimo: presentacion.stockMinimo,
          activo: presentacion.activo ?? true,
          createdAt: ahora,
          updatedAt: ahora,
        })
        .returning()

      if (!fila) {
        throw new Error('No se pudo crear la presentación.')
      }

      if (producto.esServicio && presentacion.lotesNuevos.length > 0) {
        throw new Error('Los productos de servicio no admiten lotes ni inventario.')
      }

      for (const loteNuevo of presentacion.lotesNuevos) {
        validarLoteNuevo(loteNuevo, ahora)

        const [lote] = await tx
          .insert(lotes)
          .values({
            id: randomUUID(),
            numero: loteNuevo.numero.trim(),
            productoId: producto.id,
            fechaRecepcion: ahora,
            fechaVencimiento: loteNuevo.fechaVencimiento,
            cantidad: loteNuevo.cantidad,
            cantidadDisponible: 0,
            precioCostoUnitario: loteNuevo.precioCostoUnitario,
            estado: 'DISPONIBLE',
            activo: true,
            createdAt: ahora,
            updatedAt: ahora,
          })
          .returning()

        if (!lote) {
          throw new Error('No se pudo crear el lote.')
        }

        await tx.insert(inventarios).values({
          id: randomUUID(),
          presentacionId: fila.id,
          loteId: lote.id,
          cantidad: loteNuevo.cantidad,
          stockMinimo: presentacion.stockMinimo,
          precioCosto: loteNuevo.precioCostoUnitario ?? presentacion.precioCosto,
          ubicacion: loteNuevo.ubicacion,
          ordenFefo: loteNuevo.ordenFefo,
          activo: true,
          createdAt: ahora,
          updatedAt: ahora,
        })

        await sincronizarCantidadesLote(tx, lote.id)
      }
    }

    await guardarComponentesEnTx(tx, producto.id, datos.componenteIds ?? [], ahora)

    return producto
  })
}

async function guardarComponentesEnTx(
  tx: Transaccion,
  productoId: string,
  componenteIdsEntrada: string[],
  ahora: Date,
): Promise<void> {
  const componenteIds = [
    ...new Set(
      componenteIdsEntrada.map((id) => id.trim()).filter((id) => id !== ''),
    ),
  ]

  if (componenteIds.length === 0) {
    return
  }

  const componentesActivos = await tx
    .select({ id: componentes.id })
    .from(componentes)
    .where(
      and(inArray(componentes.id, componenteIds), eq(componentes.activo, true)),
    )

  if (componentesActivos.length !== componenteIds.length) {
    throw new Error('Algún componente no existe o no está activo.')
  }

  await tx.insert(productosComponentes).values(
    componenteIds.map((componenteId) => ({
      productoId,
      componenteId,
      createdAt: ahora,
    })),
  )
}

export async function actualizarProductoCompleto(
  id: string,
  datos: DatosProductoCompleto,
): Promise<Producto> {
  if (typeof datos.nombre !== 'string' || datos.nombre.trim() === '') {
    throw new Error('El nombre es obligatorio.')
  }

  const codigo = leerTextoOpcional(datos.codigo)

  if (codigo !== null && codigo.length > MAXIMO_LONGITUD_CODIGO) {
    throw new Error('El código debe tener máximo 50 caracteres.')
  }

  const categoriaId = leerTextoOpcional(datos.categoriaId)
  const laboratorioId = leerTextoOpcional(datos.laboratorioId)
  const presentaciones = datos.presentaciones ?? []
  const ahora = new Date()

  return baseDatos.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(productos)
      .where(eq(productos.id, id))
      .limit(1)

    if (!actual) {
      throw new Error('El producto no existe.')
    }

    if (categoriaId !== null) {
      await verificarCategoriaActiva(tx, categoriaId)
    }

    if (laboratorioId !== null) {
      await verificarLaboratorioActivo(tx, laboratorioId)
    }

    if (codigo !== null) {
      await verificarCodigoDuplicado(tx, codigo, id)
    }

    const [producto] = await tx
      .update(productos)
      .set({
        nombre: normalizarTexto(datos.nombre),
        descripcion: normalizarTextoOpcional(datos.descripcion),
        codigo,
        requiereReceta: datos.requiereReceta,
        controlEspecial: datos.controlEspecial,
        esServicio: datos.esServicio,
        categoriaId,
        laboratorioId,
        updatedAt: ahora,
      })
      .where(eq(productos.id, id))
      .returning()

    if (!producto) {
      throw new Error('El producto no existe.')
    }

    const existentes = await tx
      .select()
      .from(presentacionesProducto)
      .where(eq(presentacionesProducto.productoId, id))

    const idsEntrantes = new Set(
      presentaciones
        .map((presentacion) => presentacion.id)
        .filter((valor): valor is string => typeof valor === 'string' && valor !== ''),
    )

    const idsDesactivar = existentes
      .filter((presentacion) => !idsEntrantes.has(presentacion.id))
      .map((presentacion) => presentacion.id)

    if (idsDesactivar.length > 0) {
      await tx
        .update(presentacionesProducto)
        .set({ activo: false, updatedAt: ahora })
        .where(inArray(presentacionesProducto.id, idsDesactivar))
    }

    const codigosBarras = new Set<string>()

    for (const presentacion of presentaciones) {
      validarPresentacionCompleta(presentacion)

      const codigoBarras = leerTextoOpcional(presentacion.codigoBarras)

      if (codigoBarras !== null) {
        if (codigosBarras.has(codigoBarras)) {
          throw new Error('El código de barras está repetido entre presentaciones.')
        }

        codigosBarras.add(codigoBarras)
        await verificarCodigoBarrasDuplicado(
          tx,
          codigoBarras,
          presentacion.id ?? undefined,
        )
      }

      await verificarTipoPresentacionActiva(tx, presentacion.tipoPresentacionId)
      await verificarUnidadMedidaActiva(tx, presentacion.unidadMedidaId)

      let presentacionId: string

      if (presentacion.id) {
        const existente = existentes.find((fila) => fila.id === presentacion.id)

        if (!existente) {
          throw new Error('La presentación no pertenece al producto.')
        }

        const [fila] = await tx
          .update(presentacionesProducto)
          .set({
            tipoPresentacionId: presentacion.tipoPresentacionId,
            unidadMedidaId: presentacion.unidadMedidaId,
            precioVenta: presentacion.precioVenta,
            precioCosto: presentacion.precioCosto,
            codigoBarras,
            margenPorcentaje: presentacion.margenPorcentaje,
            stockMinimo: presentacion.stockMinimo,
            activo: presentacion.activo ?? existente.activo,
            updatedAt: ahora,
          })
          .where(eq(presentacionesProducto.id, presentacion.id))
          .returning()

        if (!fila) {
          throw new Error('La presentación no existe.')
        }

        presentacionId = fila.id
      } else {
        const [fila] = await tx
          .insert(presentacionesProducto)
          .values({
            id: randomUUID(),
            productoId: producto.id,
            tipoPresentacionId: presentacion.tipoPresentacionId,
            unidadMedidaId: presentacion.unidadMedidaId,
            precioVenta: presentacion.precioVenta,
            precioCosto: presentacion.precioCosto,
            codigoBarras,
            margenPorcentaje: presentacion.margenPorcentaje,
            stockMinimo: presentacion.stockMinimo,
            activo: presentacion.activo ?? true,
            createdAt: ahora,
            updatedAt: ahora,
          })
          .returning()

        if (!fila) {
          throw new Error('No se pudo crear la presentación.')
        }

        presentacionId = fila.id
      }

      if (producto.esServicio && presentacion.lotesNuevos.length > 0) {
        throw new Error('Los productos de servicio no admiten lotes ni inventario.')
      }

      for (const loteNuevo of presentacion.lotesNuevos) {
        validarLoteNuevo(loteNuevo, ahora)

        const [lote] = await tx
          .insert(lotes)
          .values({
            id: randomUUID(),
            numero: loteNuevo.numero.trim(),
            productoId: producto.id,
            fechaRecepcion: ahora,
            fechaVencimiento: loteNuevo.fechaVencimiento,
            cantidad: loteNuevo.cantidad,
            cantidadDisponible: 0,
            precioCostoUnitario: loteNuevo.precioCostoUnitario,
            estado: 'DISPONIBLE',
            activo: true,
            createdAt: ahora,
            updatedAt: ahora,
          })
          .returning()

        if (!lote) {
          throw new Error('No se pudo crear el lote.')
        }

        await tx.insert(inventarios).values({
          id: randomUUID(),
          presentacionId,
          loteId: lote.id,
          cantidad: loteNuevo.cantidad,
          stockMinimo: presentacion.stockMinimo,
          precioCosto: loteNuevo.precioCostoUnitario ?? presentacion.precioCosto,
          ubicacion: loteNuevo.ubicacion,
          ordenFefo: loteNuevo.ordenFefo,
          activo: true,
          createdAt: ahora,
          updatedAt: ahora,
        })

        await sincronizarCantidadesLote(tx, lote.id)
      }
    }

    await tx
      .delete(productosComponentes)
      .where(eq(productosComponentes.productoId, id))

    await guardarComponentesEnTx(tx, id, datos.componenteIds ?? [], ahora)

    return producto
  })
}
