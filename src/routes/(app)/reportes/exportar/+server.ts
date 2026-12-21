import { error } from '@sveltejs/kit'
import { requerirAdmin } from '#lib/server/permisos.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import { filtrarVentas, ventasPorMetodoPago, ventasPorPeriodo, ventasPorUsuario, ventasPorCliente, productosMasVendidos, productosMenosVendidos, cierres } from '#lib/server/reportes.js'
import { ventasAnuladas, ventasPorCategoria, ventasPorLaboratorio, ventasPorPresentacion, ventasPorLote, productosSinMovimiento } from '#lib/server/reportes/ventas.js'
import { stockPorPresentacion, stockPorLote, stockBajo, stockCero, lotesProximos, lotesVencidos, ordenFEFO, valorInventario, existenciasPorCategoria, productosSinInventario } from '#lib/server/reportes/inventario.js'
import { generarCsv, generarXlsx, nombreArchivo, respuestaCsv, respuestaXlsx, type ExportSheet } from '#lib/server/exportacion.js'
import type { RequestHandler } from './$types'

function texto(valor: unknown): string | number | null {
	if (valor === null || valor === undefined) return ''
	if (typeof valor === 'number') return Number.isFinite(valor) ? valor : ''
	if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
	if (valor instanceof Date) return valor.toISOString()
	return String(valor)
}

export const GET: RequestHandler = async ({ locals, url }) => {
	const usuario = requerirAdmin(locals.usuario)
	const formato = url.searchParams.get('formato') === 'xlsx' ? 'xlsx' : 'csv'
	const reporte = (url.searchParams.get('reporte') ?? 'ventas').trim().toLowerCase()
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }

	const ahora = new Date()
	const nombre = nombreArchivo(`reporte_${reporte}`, formato, ahora)

	if (reporte === 'ventas') {
		const [resultado, porMetodo, porDia, porUsuario, porCliente, anuladas] = await Promise.all([
			filtrarVentas({ ...filtros, limite: 200, pagina: 1 }, contexto),
			ventasPorMetodoPago(filtros, contexto),
			ventasPorPeriodo(filtros, contexto, 'dia'),
			contexto.rol === 'CAJERO' ? Promise.resolve([]) : ventasPorUsuario(filtros, contexto),
			ventasPorCliente(filtros, contexto),
			ventasAnuladas(filtros, contexto),
		])

		const hojas: ExportSheet[] = [
			{
				name: 'Resumen',
				headers: ['Métrica', 'Valor'],
				rows: [
					['Ventas completadas', resultado.resumen.cantidadCompletadas],
					['Ventas anuladas', resultado.resumen.cantidadAnuladas],
					['Subtotal', resultado.resumen.subtotal],
					['Descuento', resultado.resumen.descuento],
					['Impuesto', resultado.resumen.impuesto],
					['Total', resultado.resumen.total],
					['Ticket promedio', resultado.resumen.ticketPromedio],
					['Efectivo recibido', resultado.resumen.efectivoRecibido],
					['Cambio', resultado.resumen.cambio],
				],
			},
			{
				name: 'Detalle',
				headers: ['Número', 'Fecha', 'Estado', 'Método pago', 'Cliente', 'NIT', 'Usuario', 'Subtotal', 'Descuento', 'Impuesto', 'Total', 'Efectivo recibido', 'Cambio'],
				rows: resultado.filas.map((v) => [v.numero, texto(v.fecha), v.estado, v.metodoPago, v.cliente ?? 'CF', v.nitReceptor ?? '', v.usuario, v.subtotal, v.descuento, v.impuesto, v.total, v.efectivoRecibido ?? '', v.cambio ?? '']),
			},
			{
				name: 'Pagos',
				headers: ['Método', 'Cantidad ventas', 'Total', 'Desglose MIXTO'],
				rows: porMetodo.map((m) => [m.metodoPago, m.cantidadVentas, m.total, m.desglosePagos.map((p) => `${p.metodoPago}: ${p.monto}`).join(' | ')]),
			},
			{
				name: 'Cierre',
				headers: ['Período', 'Ventas', 'Subtotal', 'Descuento', 'Impuesto', 'Total', 'Ticket promedio'],
				rows: porDia.map((d) => [d.periodo, d.cantidadVentas, d.subtotal, d.descuento, d.impuesto, d.total, d.ticketPromedio]),
			},
		]

		if (contexto.rol !== 'CAJERO') {
			hojas.push({
				name: 'Usuarios',
				headers: ['Usuario', 'Ventas', 'Subtotal', 'Descuento', 'Total', 'Ticket promedio'],
				rows: porUsuario.map((u) => [u.usuario, u.cantidadVentas, u.subtotal, u.descuento, u.total, u.ticketPromedio]),
			})
		}

		hojas.push({
			name: 'Clientes',
			headers: ['Cliente', 'NIT', 'Ventas', 'Total'],
			rows: porCliente.map((c) => [c.cliente, c.nitReceptor ?? '', c.cantidadVentas, c.total]),
		})
		hojas.push({
			name: 'Anuladas',
			headers: ['Número', 'Fecha', 'Cliente', 'Usuario', 'Método', 'Total'],
			rows: anuladas.map((v) => [v.numero, texto(v.fecha), v.cliente ?? 'CF', v.usuario, v.metodoPago, v.total]),
		})

		if (formato === 'csv') {
			// CSV: una sola tabla (detalle). Incluye resumen como primeras filas no aplica; usamos detalle.
			const hoja = hojas[1]
			return respuestaCsv(nombre, hoja.headers, hoja.rows)
		}
		return respuestaXlsx(nombre, hojas)
	}

	if (reporte === 'productos') {
		const limiteProductos = [10, 25, 50, 100].includes(filtros.limite) ? filtros.limite : 50
		const ordenProductos = filtros.ordenProductos ?? 'cantidad'
		const [mas, menos, sinMov, porCategoria, porLab, porPres, porLote] = await Promise.all([
			productosMasVendidos(filtros, contexto, limiteProductos, ordenProductos),
			productosMenosVendidos(filtros, contexto, 200),
			productosSinMovimiento(filtros, contexto),
			ventasPorCategoria(filtros, contexto),
			ventasPorLaboratorio(filtros, contexto),
			ventasPorPresentacion(filtros, contexto),
			ventasPorLote(filtros, contexto),
		])

		const hojas: ExportSheet[] = [
			{ name: 'Productos', headers: ['Tipo', 'Producto', 'Presentación', 'Categoría/Lab', 'Cantidad', 'Subtotal', 'Descuento', 'Total', 'Número ventas'], rows: [
				...mas.map((f) => ['Más vendido', f.producto, f.presentacion, f.categoria ?? '', f.cantidad, f.subtotal, f.descuento, f.total, f.numeroVentas]),
				...menos.map((f) => ['Menos vendido', f.producto, f.presentacion, f.categoria ?? '', f.cantidad, f.subtotal, f.descuento, f.total, f.numeroVentas]),
			] },
			{ name: 'Detalle', headers: ['Producto', 'Presentación', 'Cantidad', 'Subtotal', 'Descuento', 'Total', 'Número ventas'], rows: porPres.map((f) => [f.producto, f.presentacion, f.cantidad, f.subtotal, f.descuento, f.total, f.numeroVentas]) },
			{ name: 'Lotes', headers: ['Producto', 'Lote', 'Cantidad', 'Total', 'Número ventas'], rows: porLote.map((f) => [f.producto, f.numeroLote, f.cantidad, f.total, f.numeroVentas]) },
			{ name: 'Resumen', headers: ['Agrupación', 'Nombre', 'Cantidad', 'Subtotal', 'Descuento', 'Total', 'Número ventas'], rows: [
				...porCategoria.map((f) => ['Categoría', f.nombre, f.cantidad, f.subtotal, f.descuento, f.total, f.numeroVentas]),
				...porLab.map((f) => ['Laboratorio', f.nombre, f.cantidad, f.subtotal, f.descuento, f.total, f.numeroVentas]),
			] },
			{ name: 'SinMovimiento', headers: ['Producto', 'Presentación', 'Categoría'], rows: sinMov.map((f) => [f.producto, f.presentacion, f.categoria ?? '']) },
		]

		if (formato === 'csv') {
			const hoja = hojas[1]
			return respuestaCsv(nombre, hoja.headers, hoja.rows)
		}
		return respuestaXlsx(nombre, hojas)
	}

	if (reporte === 'inventario') {
		const [porPresentacion, porLote, bajos, ceros, sinInv, prox7, prox30, vencidos, fefo, valor, porCategoria] = await Promise.all([
			stockPorPresentacion(filtros),
			stockPorLote(filtros),
			stockBajo(filtros),
			stockCero(filtros),
			productosSinInventario(filtros),
			lotesProximos(filtros, 7),
			lotesProximos(filtros, 30),
			lotesVencidos(filtros),
			ordenFEFO(filtros),
			valorInventario(filtros),
			existenciasPorCategoria(filtros),
		])

		const hojas: ExportSheet[] = [
			{ name: 'Resumen', headers: ['Métrica', 'Valor'], rows: [
				['Valor costo inventario', valor.valorCosto],
				['Valor venta potencial', valor.valorVentaPotencial],
				['Productos con costo', valor.productosConCosto],
				['Productos sin costo', valor.productosSinCosto],
			] },
			{ name: 'Inventario', headers: ['Producto', 'Presentación', 'Categoría', 'Disponible', 'Stock mínimo', 'Costo promedio', 'Valor costo', 'Valor venta potencial', 'Es servicio'], rows: porPresentacion.map((f) => [f.producto, f.presentacion, f.categoria ?? '', f.disponible, f.stockMinimo, f.costoUnitarioPromedio ?? '', f.valorCosto ?? '', f.valorVentaPotencial ?? '', f.esServicio ? 'Sí' : 'No']) },
			{ name: 'Lotes', headers: ['Producto', 'Presentación', 'Lote', 'Fecha vencimiento', 'Estado', 'Disponible lote', 'Cantidad inventario', 'Costo unitario', 'Valor costo', 'Días para vencer'], rows: porLote.map((f) => [f.producto, f.presentacion, f.numeroLote, texto(f.fechaVencimiento), f.estado, f.cantidadDisponibleLote, f.cantidadInventario, f.precioCostoUnitario ?? '', f.valorCosto ?? '', f.diasParaVencer]) },
			{ name: 'BajoCero', headers: ['Tipo', 'Producto', 'Presentación', 'Disponible', 'Stock mínimo'], rows: [
				...bajos.map((f) => ['Stock bajo', f.producto, f.presentacion, f.disponible, f.stockMinimo]),
				...ceros.map((f) => ['Stock agotado', f.producto, f.presentacion, f.disponible, f.stockMinimo]),
				...sinInv.map((f) => ['Sin inventario', f.producto, f.presentacion, f.disponible, f.stockMinimo]),
			] },
			{ name: 'Vencimientos', headers: ['Tipo', 'Producto', 'Lote', 'Fecha vencimiento', 'Días para vencer', 'Disponible'], rows: [
				...vencidos.map((f) => ['Vencido', f.producto, f.numeroLote, texto(f.fechaVencimiento), f.diasParaVencer, f.cantidadDisponibleLote]),
				...prox7.map((f) => ['Próximo 7 días', f.producto, f.numeroLote, texto(f.fechaVencimiento), f.diasParaVencer, f.cantidadDisponibleLote]),
				...prox30.map((f) => ['Próximo 30 días', f.producto, f.numeroLote, texto(f.fechaVencimiento), f.diasParaVencer, f.cantidadDisponibleLote]),
			] },
			{ name: 'FEFO', headers: ['Producto', 'Presentación', 'Lote', 'Fecha vencimiento', 'Días para vencer', 'Cantidad disponible', 'Sugerencia'], rows: fefo.map((f) => [f.producto, f.presentacion, f.numeroLote, texto(f.fechaVencimiento), f.diasParaVencer, f.cantidadDisponibleLote, 'Usar primero']) },
			{ name: 'Categorias', headers: ['Categoría', 'Disponible', 'Valor costo', 'Valor venta potencial'], rows: porCategoria.map((f) => [f.categoria, f.disponible, f.valorCosto ?? '', f.valorVentaPotencial ?? '']) },
		]

		if (formato === 'csv') {
			return respuestaCsv(nombre, hojas[1].headers, hojas[1].rows)
		}
		return respuestaXlsx(nombre, hojas)
	}

	if (reporte === 'cierres') {
		const [porDia, porUsuario, porMetodo, detalle] = await Promise.all([
			cierres(filtros, contexto, { dia: true, usuario: false, metodoPago: false }),
			contexto.rol === 'CAJERO' ? Promise.resolve([]) : cierres(filtros, contexto, { dia: false, usuario: true, metodoPago: false }),
			cierres(filtros, contexto, { dia: false, usuario: false, metodoPago: true }),
			cierres(filtros, contexto, { dia: true, usuario: contexto.rol !== 'CAJERO', metodoPago: true }),
		])

		const hojas: ExportSheet[] = [
			{ name: 'Resumen', headers: ['Tipo', 'Día/Usuario/Método', 'Cantidad ventas', 'Subtotal', 'Descuento', 'Total', 'Efectivo recibido', 'Cambio'], rows: [
				...porDia.map((f) => ['Día', f.dia, f.cantidadVentas, f.subtotal, f.descuento, f.total, f.efectivoRecibido, f.cambio]),
				...porMetodo.map((f) => ['Método', f.metodoPago, f.cantidadVentas, f.subtotal, f.descuento, f.total, f.efectivoRecibido, f.cambio]),
				...porUsuario.map((f) => ['Usuario', f.usuario ?? '', f.cantidadVentas, f.subtotal, f.descuento, f.total, f.efectivoRecibido, f.cambio]),
			] },
			{ name: 'Cierre', headers: ['Día', 'Usuario', 'Método', 'Cantidad ventas', 'Subtotal', 'Descuento', 'Total', 'Efectivo recibido', 'Cambio'], rows: detalle.map((f) => [f.dia, f.usuario ?? '', f.metodoPago, f.cantidadVentas, f.subtotal, f.descuento, f.total, f.efectivoRecibido, f.cambio]) },
		]
		if (formato === 'csv') return respuestaCsv(nombre, hojas[1].headers, hojas[1].rows)
		return respuestaXlsx(nombre, hojas)
	}

	throw error(400, 'Tipo de reporte no válido.')
}
