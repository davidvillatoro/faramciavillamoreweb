import { and, asc, desc, eq, gt, gte, lt, lte, sql } from 'drizzle-orm'
import {
	categorias,
	inventarios,
	lotes,
	presentacionesProducto,
	productos,
	tiposPresentacion,
	unidadesMedida,
} from '../../../schema.js'
import { baseDatos } from '../db.js'
import type { FiltrosReporte } from '#lib/validacion/reportes.js'

function numero(valor: unknown): number {
	const n = typeof valor === 'number' ? valor : Number(valor ?? 0)
	return Number.isFinite(n) ? n : 0
}

function redondear(valor: number): number {
	return Math.round((valor + Number.EPSILON) * 100) / 100
}

export type FilaStockPresentacion = {
	productoId: string
	producto: string
	presentacionId: string
	presentacion: string
	categoria: string | null
	laboratorioId: string | null
	stockMinimo: number
	disponible: number
	costoUnitarioPromedio: number | null
	valorCosto: number | null
	valorVentaPotencial: number | null
	esServicio: boolean
}

export async function stockPorPresentacion(filtros: FiltrosReporte): Promise<FilaStockPresentacion[]> {
	const condiciones = [eq(presentacionesProducto.activo, true), eq(productos.activo, true)]
	if (filtros.productoId) condiciones.push(eq(productos.id, filtros.productoId))
	if (filtros.presentacionId) condiciones.push(eq(presentacionesProducto.id, filtros.presentacionId))
	if (filtros.categoriaId) condiciones.push(eq(productos.categoriaId, filtros.categoriaId))
	if (filtros.laboratorioId) condiciones.push(eq(productos.laboratorioId, filtros.laboratorioId))
	if (filtros.busqueda?.trim()) {
		const patron = `%${filtros.busqueda.trim()}%`
		condiciones.push(sql`(${productos.nombre} ilike ${patron} or coalesce(${productos.codigo}, '') ilike ${patron})`)
	}

	const filas = await baseDatos
		.select({
			productoId: productos.id,
			producto: productos.nombre,
			presentacionId: presentacionesProducto.id,
			presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
			categoria: categorias.nombre,
			laboratorioId: productos.laboratorioId,
			stockMinimo: presentacionesProducto.stockMinimo,
			disponible: sql<number>`coalesce(sum(case when ${inventarios.activo} = true and ${lotes.activo} = true and ${lotes.estado} = 'DISPONIBLE' and ${lotes.fechaVencimiento} >= now() and ${inventarios.cantidad} > 0 and ${lotes.cantidadDisponible} > 0 then ${inventarios.cantidad} else 0 end), 0)`,
			costoUnitarioPromedio: sql<number | null>`avg(case when ${inventarios.activo} = true then coalesce(${lotes.precioCostoUnitario}, ${inventarios.precioCosto}, ${presentacionesProducto.precioCosto}) end)`,
			precioVenta: presentacionesProducto.precioVenta,
			esServicio: productos.esServicio,
		})
		.from(presentacionesProducto)
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
		.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
		.leftJoin(categorias, eq(categorias.id, productos.categoriaId))
		.leftJoin(inventarios, eq(inventarios.presentacionId, presentacionesProducto.id))
		.leftJoin(lotes, eq(lotes.id, inventarios.loteId))
		.where(and(...condiciones))
		.groupBy(
			productos.id,
			productos.nombre,
			presentacionesProducto.id,
			tiposPresentacion.nombre,
			unidadesMedida.abreviatura,
			categorias.nombre,
			productos.laboratorioId,
			presentacionesProducto.stockMinimo,
			presentacionesProducto.precioVenta,
			productos.esServicio,
		)
		.orderBy(asc(productos.nombre), asc(tiposPresentacion.nombre))

	return filas.map((fila) => {
		const disponible = Number(fila.disponible ?? 0)
		const costo = fila.costoUnitarioPromedio === null ? null : numero(fila.costoUnitarioPromedio)
		const precioVenta = numero(fila.precioVenta)
		return {
			productoId: String(fila.productoId),
			producto: String(fila.producto),
			presentacionId: String(fila.presentacionId),
			presentacion: String(fila.presentacion),
			categoria: fila.categoria ? String(fila.categoria) : null,
			laboratorioId: fila.laboratorioId ? String(fila.laboratorioId) : null,
			stockMinimo: Number(fila.stockMinimo ?? 0),
			disponible,
			costoUnitarioPromedio: costo === null ? null : redondear(costo),
			valorCosto: costo === null ? null : redondear(disponible * costo),
			valorVentaPotencial: precioVenta > 0 ? redondear(disponible * precioVenta) : null,
			esServicio: Boolean(fila.esServicio),
		}
	})
}

export type FilaStockProducto = {
	productoId: string
	producto: string
	categoria: string | null
	esServicio: boolean
	stockMinimo: number
	disponible: number
	valorCosto: number | null
	valorVentaPotencial: number | null
}

export async function stockPorProducto(filtros: FiltrosReporte): Promise<FilaStockProducto[]> {
	const porPresentacion = await stockPorPresentacion(filtros)
	const mapa = new Map<string, FilaStockProducto>()
	for (const fila of porPresentacion) {
		const actual = mapa.get(fila.productoId)
		if (!actual) {
			mapa.set(fila.productoId, {
				productoId: fila.productoId,
				producto: fila.producto,
				categoria: fila.categoria,
				esServicio: fila.esServicio,
				stockMinimo: fila.stockMinimo,
				disponible: fila.disponible,
				valorCosto: fila.valorCosto,
				valorVentaPotencial: fila.valorVentaPotencial,
			})
			continue
		}
		actual.stockMinimo += fila.stockMinimo
		actual.disponible += fila.disponible
		actual.valorCosto = actual.valorCosto === null && fila.valorCosto === null ? null : redondear(numero(actual.valorCosto) + numero(fila.valorCosto))
		actual.valorVentaPotencial =
			actual.valorVentaPotencial === null && fila.valorVentaPotencial === null
				? null
				: redondear(numero(actual.valorVentaPotencial) + numero(fila.valorVentaPotencial))
	}
	return [...mapa.values()].sort((a, b) => a.producto.localeCompare(b.producto))
}

export type FilaStockLote = {
	loteId: string
	numeroLote: string
	productoId: string
	producto: string
	presentacionId: string
	presentacion: string
	fechaVencimiento: Date
	estado: string
	cantidadDisponibleLote: number
	cantidadInventario: number
	precioCostoUnitario: number | null
	valorCosto: number | null
	diasParaVencer: number
}

export async function stockPorLote(filtros: FiltrosReporte): Promise<FilaStockLote[]> {
	const condiciones = [eq(inventarios.activo, true), eq(lotes.activo, true), eq(productos.activo, true)]
	if (filtros.productoId) condiciones.push(eq(productos.id, filtros.productoId))
	if (filtros.presentacionId) condiciones.push(eq(presentacionesProducto.id, filtros.presentacionId))
	if (filtros.categoriaId) condiciones.push(eq(productos.categoriaId, filtros.categoriaId))
	if (filtros.laboratorioId) condiciones.push(eq(productos.laboratorioId, filtros.laboratorioId))
	if (filtros.busqueda?.trim()) {
		const patron = `%${filtros.busqueda.trim()}%`
		condiciones.push(sql`(${productos.nombre} ilike ${patron} or ${lotes.numero} ilike ${patron} or coalesce(${productos.codigo}, '') ilike ${patron})`)
	}

	const filas = await baseDatos
		.select({
			loteId: lotes.id,
			numeroLote: lotes.numero,
			productoId: productos.id,
			producto: productos.nombre,
			presentacionId: presentacionesProducto.id,
			presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
			fechaVencimiento: lotes.fechaVencimiento,
			estado: lotes.estado,
			cantidadDisponibleLote: lotes.cantidadDisponible,
			cantidadInventario: inventarios.cantidad,
			precioCostoUnitario: lotes.precioCostoUnitario,
			precioCostoInventario: inventarios.precioCosto,
		})
		.from(inventarios)
		.innerJoin(lotes, eq(lotes.id, inventarios.loteId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, inventarios.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
		.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
		.where(and(...condiciones))
		.orderBy(asc(lotes.fechaVencimiento), asc(productos.nombre))

	const ahora = new Date()
	return filas.map((fila) => {
		const costo = fila.precioCostoUnitario ?? fila.precioCostoInventario
		const cantidad = Number(fila.cantidadInventario ?? 0)
		const vence = new Date(fila.fechaVencimiento)
		const dias = Math.ceil((vence.getTime() - ahora.getTime()) / (1000 * 60 * 60 * 24))
		return {
			loteId: String(fila.loteId),
			numeroLote: String(fila.numeroLote),
			productoId: String(fila.productoId),
			producto: String(fila.producto),
			presentacionId: String(fila.presentacionId),
			presentacion: String(fila.presentacion),
			fechaVencimiento: vence,
			estado: String(fila.estado),
			cantidadDisponibleLote: Number(fila.cantidadDisponibleLote ?? 0),
			cantidadInventario: cantidad,
			precioCostoUnitario: costo === null ? null : redondear(numero(costo)),
			valorCosto: costo === null ? null : redondear(cantidad * numero(costo)),
			diasParaVencer: dias,
		}
	})
}

export async function stockBajo(filtros: FiltrosReporte): Promise<FilaStockPresentacion[]> {
	const filas = await stockPorPresentacion(filtros)
	// Bajo: por encima de cero y hasta el mínimo. Los de cero van en stockCero.
	return filas.filter((fila) => !fila.esServicio && fila.disponible > 0 && fila.disponible <= fila.stockMinimo)
}

export async function stockCero(filtros: FiltrosReporte): Promise<FilaStockPresentacion[]> {
	const filas = await stockPorPresentacion(filtros)
	return filas.filter((fila) => !fila.esServicio && fila.disponible === 0)
}

export async function productosSinInventario(filtros: FiltrosReporte): Promise<FilaStockPresentacion[]> {
	const filas = await stockPorPresentacion(filtros)
	// Sin inventario: no hay registros/cantidad disponible y no es servicio.
	return filas.filter((fila) => !fila.esServicio && fila.disponible === 0)
}

export async function lotesProximos(filtros: FiltrosReporte, dias = 30): Promise<FilaStockLote[]> {
	const filas = await stockPorLote(filtros)
	const limite = Math.max(1, Math.trunc(dias))
	return filas.filter((fila) => fila.cantidadDisponibleLote > 0 && fila.diasParaVencer >= 0 && fila.diasParaVencer <= limite)
}

export async function lotesVencidos(filtros: FiltrosReporte): Promise<FilaStockLote[]> {
	const filas = await stockPorLote(filtros)
	// Vencido por vista: fecha < now() y cantidadDisponible > 0
	return filas.filter((fila) => fila.cantidadDisponibleLote > 0 && fila.fechaVencimiento.getTime() < Date.now())
}

export async function ordenFEFO(filtros: FiltrosReporte): Promise<FilaStockLote[]> {
	const filas = await stockPorLote(filtros)
	return filas
		.filter((fila) => fila.cantidadInventario > 0 && fila.cantidadDisponibleLote > 0)
		.sort((a, b) => {
			const fv = a.fechaVencimiento.getTime() - b.fechaVencimiento.getTime()
			if (fv !== 0) return fv
			return a.producto.localeCompare(b.producto)
		})
}

export type ResumenValorInventario = {
	valorCosto: number
	valorVentaPotencial: number
	productosConCosto: number
	productosSinCosto: number
}

export async function valorInventario(filtros: FiltrosReporte): Promise<ResumenValorInventario> {
	const filas = await stockPorPresentacion(filtros)
	let valorCosto = 0
	let valorVentaPotencial = 0
	let productosConCosto = 0
	let productosSinCosto = 0
	for (const fila of filas) {
		if (fila.esServicio) continue
		if (fila.valorCosto === null) {
			if (fila.disponible > 0) productosSinCosto += 1
		} else {
			valorCosto += fila.valorCosto
			if (fila.disponible > 0) productosConCosto += 1
		}
		if (fila.valorVentaPotencial !== null) valorVentaPotencial += fila.valorVentaPotencial
	}
	return {
		valorCosto: redondear(valorCosto),
		valorVentaPotencial: redondear(valorVentaPotencial),
		productosConCosto,
		productosSinCosto,
	}
}

export async function existenciasPorCategoria(filtros: FiltrosReporte): Promise<Array<{ categoria: string; disponible: number; valorCosto: number | null; valorVentaPotencial: number | null }>> {
	const filas = await stockPorPresentacion(filtros)
	const mapa = new Map<string, { categoria: string; disponible: number; valorCosto: number | null; valorVentaPotencial: number | null }>()
	for (const fila of filas) {
		if (fila.esServicio) continue
		const nombre = fila.categoria ?? 'Sin categoría'
		const actual = mapa.get(nombre) ?? { categoria: nombre, disponible: 0, valorCosto: null, valorVentaPotencial: null }
		actual.disponible += fila.disponible
		actual.valorCosto = actual.valorCosto === null && fila.valorCosto === null ? null : redondear(numero(actual.valorCosto) + numero(fila.valorCosto))
		actual.valorVentaPotencial = actual.valorVentaPotencial === null && fila.valorVentaPotencial === null ? null : redondear(numero(actual.valorVentaPotencial) + numero(fila.valorVentaPotencial))
		mapa.set(nombre, actual)
	}
	return [...mapa.values()].sort((a, b) => a.categoria.localeCompare(b.categoria))
}
