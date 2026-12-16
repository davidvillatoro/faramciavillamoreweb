import { and, asc, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm'
import {
	categorias,
	clientes,
	laboratorios,
	lotes,
	presentacionesProducto,
	productos,
	tiposPresentacion,
	unidadesMedida,
	usuarios,
	ventaItems,
	ventas,
} from '../../../schema.js'
import { baseDatos } from '../db.js'
import type { FiltrosReporte } from '#lib/validacion/reportes.js'
import { construirWhereVentas, type ContextoReportes } from '../reportes.js'

function numero(valor: unknown): number {
	const n = typeof valor === 'number' ? valor : Number(valor ?? 0)
	return Number.isFinite(n) ? n : 0
}
function redondear(valor: number): number {
	return Math.round((valor + Number.EPSILON) * 100) / 100
}

function whereItems(filtros: FiltrosReporte, contexto: ContextoReportes): SQL | undefined {
	const condiciones: SQL[] = []
	if (contexto.rol === 'CAJERO') condiciones.push(eq(ventas.usuarioId, contexto.usuarioId))
	else if (filtros.usuarioId) condiciones.push(eq(ventas.usuarioId, filtros.usuarioId))
	if (filtros.fechaInicio) condiciones.push(sql`${ventas.fecha} >= ${filtros.fechaInicio}`)
	if (filtros.fechaFin) condiciones.push(sql`${ventas.fecha} <= ${filtros.fechaFin}`)
	if (filtros.metodoPago) condiciones.push(eq(ventas.metodoPago, filtros.metodoPago))
	condiciones.push(eq(ventas.estado, filtros.estado ?? 'COMPLETADA'))
	if (filtros.clienteId) condiciones.push(eq(ventas.clienteId, filtros.clienteId))
	if (filtros.productoId) condiciones.push(eq(presentacionesProducto.productoId, filtros.productoId))
	if (filtros.presentacionId) condiciones.push(eq(ventaItems.presentacionId, filtros.presentacionId))
	if (filtros.categoriaId) condiciones.push(eq(productos.categoriaId, filtros.categoriaId))
	if (filtros.laboratorioId) condiciones.push(eq(productos.laboratorioId, filtros.laboratorioId))
	const busqueda = filtros.busqueda?.trim()
	if (busqueda) {
		const patron = `%${busqueda}%`
		condiciones.push(or(ilike(productos.nombre, patron), ilike(productos.codigo, patron), ilike(lotes.numero, patron))!)
	}
	return condiciones.length > 0 ? and(...condiciones) : undefined
}

export type FilaAgrupadaProducto = {
	id: string
	nombre: string
	cantidad: number
	subtotal: number
	descuento: number
	total: number
	numeroVentas: number
}

export async function ventasPorCategoria(filtros: FiltrosReporte, contexto: ContextoReportes): Promise<FilaAgrupadaProducto[]> {
	const where = whereItems(filtros, contexto)
	const filas = await baseDatos
		.select({
			id: sql<string>`coalesce(${categorias.id}, 'sin-categoria')`,
			nombre: sql<string>`coalesce(${categorias.nombre}, 'Sin categoría')`,
			cantidad: sql<number>`coalesce(sum(${ventaItems.cantidad}), 0)`,
			subtotal: sql<number>`coalesce(sum(${ventaItems.subtotal} + ${ventaItems.descuento}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventaItems.descuento}), 0)`,
			total: sql<number>`coalesce(sum(${ventaItems.subtotal}), 0)`,
			numeroVentas: sql<number>`count(distinct ${ventas.id})`,
		})
		.from(ventaItems)
		.innerJoin(ventas, eq(ventas.id, ventaItems.ventaId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.leftJoin(categorias, eq(categorias.id, productos.categoriaId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(categorias.id, categorias.nombre)
		.orderBy(desc(sql`coalesce(sum(${ventaItems.subtotal}), 0)`))
	return filas.map((f) => ({ id: String(f.id), nombre: String(f.nombre), cantidad: Number(f.cantidad ?? 0), subtotal: redondear(numero(f.subtotal)), descuento: redondear(numero(f.descuento)), total: redondear(numero(f.total)), numeroVentas: Number(f.numeroVentas ?? 0) }))
}

export async function ventasPorLaboratorio(filtros: FiltrosReporte, contexto: ContextoReportes): Promise<FilaAgrupadaProducto[]> {
	const where = whereItems(filtros, contexto)
	const filas = await baseDatos
		.select({
			id: sql<string>`coalesce(${laboratorios.id}, 'sin-laboratorio')`,
			nombre: sql<string>`coalesce(${laboratorios.nombre}, 'Sin laboratorio')`,
			cantidad: sql<number>`coalesce(sum(${ventaItems.cantidad}), 0)`,
			subtotal: sql<number>`coalesce(sum(${ventaItems.subtotal} + ${ventaItems.descuento}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventaItems.descuento}), 0)`,
			total: sql<number>`coalesce(sum(${ventaItems.subtotal}), 0)`,
			numeroVentas: sql<number>`count(distinct ${ventas.id})`,
		})
		.from(ventaItems)
		.innerJoin(ventas, eq(ventas.id, ventaItems.ventaId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(laboratorios.id, laboratorios.nombre)
		.orderBy(desc(sql`coalesce(sum(${ventaItems.subtotal}), 0)`))
	return filas.map((f) => ({ id: String(f.id), nombre: String(f.nombre), cantidad: Number(f.cantidad ?? 0), subtotal: redondear(numero(f.subtotal)), descuento: redondear(numero(f.descuento)), total: redondear(numero(f.total)), numeroVentas: Number(f.numeroVentas ?? 0) }))
}

export async function ventasPorPresentacion(filtros: FiltrosReporte, contexto: ContextoReportes) {
	const where = whereItems(filtros, contexto)
	const filas = await baseDatos
		.select({
			id: presentacionesProducto.id,
			producto: productos.nombre,
			presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
			cantidad: sql<number>`coalesce(sum(${ventaItems.cantidad}), 0)`,
			subtotal: sql<number>`coalesce(sum(${ventaItems.subtotal} + ${ventaItems.descuento}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventaItems.descuento}), 0)`,
			total: sql<number>`coalesce(sum(${ventaItems.subtotal}), 0)`,
			numeroVentas: sql<number>`count(distinct ${ventas.id})`,
		})
		.from(ventaItems)
		.innerJoin(ventas, eq(ventas.id, ventaItems.ventaId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
		.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(presentacionesProducto.id, productos.nombre, tiposPresentacion.nombre, unidadesMedida.abreviatura)
		.orderBy(desc(sql`coalesce(sum(${ventaItems.cantidad}), 0)`))
	return filas.map((f) => ({ id: String(f.id), producto: String(f.producto), presentacion: String(f.presentacion), cantidad: Number(f.cantidad ?? 0), subtotal: redondear(numero(f.subtotal)), descuento: redondear(numero(f.descuento)), total: redondear(numero(f.total)), numeroVentas: Number(f.numeroVentas ?? 0) }))
}

export async function ventasPorLote(filtros: FiltrosReporte, contexto: ContextoReportes) {
	const where = whereItems(filtros, contexto)
	const filas = await baseDatos
		.select({
			loteId: sql<string>`coalesce(${ventaItems.loteId}::text, 'sin-lote')`,
			numeroLote: sql<string>`coalesce(${lotes.numero}, 'Sin lote')`,
			producto: productos.nombre,
			cantidad: sql<number>`coalesce(sum(${ventaItems.cantidad}), 0)`,
			total: sql<number>`coalesce(sum(${ventaItems.subtotal}), 0)`,
			numeroVentas: sql<number>`count(distinct ${ventas.id})`,
		})
		.from(ventaItems)
		.innerJoin(ventas, eq(ventas.id, ventaItems.ventaId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(ventaItems.loteId, lotes.numero, productos.nombre)
		.orderBy(desc(sql`coalesce(sum(${ventaItems.subtotal}), 0)`))
	return filas.map((f) => ({ loteId: String(f.loteId), numeroLote: String(f.numeroLote), producto: String(f.producto), cantidad: Number(f.cantidad ?? 0), total: redondear(numero(f.total)), numeroVentas: Number(f.numeroVentas ?? 0) }))
}

export async function productosSinMovimiento(filtros: FiltrosReporte, contexto: ContextoReportes) {
	// Productos/presentaciones activos sin ventas COMPLETADA en el período filtrado.
	// Respeta filtros de producto/categoría/lab/búsqueda; ignora estado pedido y usa COMPLETADA.
	const condicionesPeriodo: SQL[] = [eq(ventas.estado, 'COMPLETADA')]
	if (contexto.rol === 'CAJERO') condicionesPeriodo.push(eq(ventas.usuarioId, contexto.usuarioId))
	else if (filtros.usuarioId) condicionesPeriodo.push(eq(ventas.usuarioId, filtros.usuarioId))
	if (filtros.fechaInicio) condicionesPeriodo.push(sql`${ventas.fecha} >= ${filtros.fechaInicio}`)
	if (filtros.fechaFin) condicionesPeriodo.push(sql`${ventas.fecha} <= ${filtros.fechaFin}`)
	if (filtros.clienteId) condicionesPeriodo.push(eq(ventas.clienteId, filtros.clienteId))
	const wherePeriodo = and(...condicionesPeriodo)

	const condicionesProducto: SQL[] = [eq(productos.activo, true), eq(presentacionesProducto.activo, true)]
	if (filtros.productoId) condicionesProducto.push(eq(productos.id, filtros.productoId))
	if (filtros.presentacionId) condicionesProducto.push(eq(presentacionesProducto.id, filtros.presentacionId))
	if (filtros.categoriaId) condicionesProducto.push(eq(productos.categoriaId, filtros.categoriaId))
	if (filtros.laboratorioId) condicionesProducto.push(eq(productos.laboratorioId, filtros.laboratorioId))
	if (filtros.busqueda?.trim()) {
		const patron = `%${filtros.busqueda.trim()}%`
		condicionesProducto.push(or(ilike(productos.nombre, patron), ilike(productos.codigo, patron))!)
	}

	const filas = await baseDatos
		.select({
			productoId: productos.id,
			producto: productos.nombre,
			presentacionId: presentacionesProducto.id,
			presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
			categoria: categorias.nombre,
		})
		.from(presentacionesProducto)
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
		.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
		.leftJoin(categorias, eq(categorias.id, productos.categoriaId))
		.where(and(
			...condicionesProducto,
			sql`not exists (
				select 1
				from ${ventaItems} vi
				inner join ${ventas} v on v.id = vi."ventaId"
				where vi."presentacionId" = ${presentacionesProducto.id}
				and ${wherePeriodo ?? sql`true`}
			)`,
		))
		.orderBy(asc(productos.nombre))

	return filas.map((f) => ({ productoId: String(f.productoId), producto: String(f.producto), presentacionId: String(f.presentacionId), presentacion: String(f.presentacion), categoria: f.categoria ? String(f.categoria) : null }))
}

export async function ventasAnuladas(filtros: FiltrosReporte, contexto: ContextoReportes) {
	const where = construirWhereVentas({ ...filtros, estado: 'ANULADA' }, contexto)
	const filas = await baseDatos
		.select({
			id: ventas.id,
			numero: ventas.numero,
			fecha: ventas.fecha,
			usuario: usuarios.nombre,
			cliente: clientes.nombre,
			total: ventas.total,
			metodoPago: ventas.metodoPago,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.orderBy(desc(ventas.fecha))
		.limit(200)
	return filas.map((f) => ({ id: String(f.id), numero: Number(f.numero), fecha: f.fecha, usuario: String(f.usuario), cliente: f.cliente ? String(f.cliente) : null, total: redondear(numero(f.total)), metodoPago: String(f.metodoPago) }))
}
