import {
	and,
	asc,
	countDistinct,
	desc,
	eq,
	gte,
	ilike,
	lte,
	or,
	sql,
	type SQL,
} from 'drizzle-orm'
import {
	categorias,
	clientes,
	laboratorios,
	lotes,
	pagos,
	presentacionesProducto,
	productos,
	tiposPresentacion,
	unidadesMedida,
	usuarios,
	ventaItems,
	ventas,
} from '../../schema.js'
import { baseDatos } from './db.js'
import type { FiltrosReporte } from '#lib/validacion/reportes.js'

export type ContextoReportes = {
	rol: 'ADMIN' | 'CAJERO' | 'FARMACEUTICO'
	usuarioId: string
}

export type ResumenVentas = {
	cantidadVentas: number
	cantidadCompletadas: number
	cantidadAnuladas: number
	subtotal: number
	descuento: number
	impuesto: number
	total: number
	ticketPromedio: number
	efectivoRecibido: number
	cambio: number
}

export type VentaReporteFila = {
	id: string
	numero: number
	fecha: Date
	estado: 'COMPLETADA' | 'ANULADA' | 'PENDIENTE' | 'FACTURADA'
	metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CREDITO'
	subtotal: number
	descuento: number
	impuesto: number
	total: number
	efectivoRecibido: number | null
	cambio: number | null
	usuarioId: string
	usuario: string
	clienteId: string | null
	cliente: string | null
	nitReceptor: string | null
}

export type ResultadoFiltrarVentas = {
	filas: VentaReporteFila[]
	total: number
	pagina: number
	porPagina: number
	totalPaginas: number
	resumen: ResumenVentas
}

function numero(valor: unknown): number {
	const n = typeof valor === 'number' ? valor : Number(valor ?? 0)
	return Number.isFinite(n) ? n : 0
}

function redondear(valor: number): number {
	return Math.round((valor + Number.EPSILON) * 100) / 100
}

function condicionBusquedaVentas(busqueda: string | undefined): SQL | undefined {
	const texto = busqueda?.trim()
	if (!texto) return undefined
	const patron = `%${texto}%`
	const numeroBusqueda = Number.parseInt(texto, 10)
	const condiciones: SQL[] = [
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
					or coalesce(p.codigo, '') ilike ${patron}
					or coalesce(vi."loteId"::text, '') ilike ${patron}
					or coalesce(l.numero, '') ilike ${patron}
				)
		)`,
	]
	if (Number.isInteger(numeroBusqueda) && numeroBusqueda > 0) {
		condiciones.push(eq(ventas.numero, numeroBusqueda))
	}
	return or(...condiciones)
}

function condicionProductoRelacionado(filtros: FiltrosReporte): SQL | undefined {
	const necesita =
		!!filtros.productoId || !!filtros.presentacionId || !!filtros.categoriaId || !!filtros.laboratorioId
	if (!necesita) return undefined

	const condiciones: SQL[] = [sql`vi."ventaId" = ${ventas.id}`]
	if (filtros.presentacionId) condiciones.push(sql`vi."presentacionId" = ${filtros.presentacionId}`)
	if (filtros.productoId) condiciones.push(sql`pp."productoId" = ${filtros.productoId}`)
	if (filtros.categoriaId) condiciones.push(sql`p."categoriaId" = ${filtros.categoriaId}`)
	if (filtros.laboratorioId) condiciones.push(sql`p."laboratorioId" = ${filtros.laboratorioId}`)

	const whereInterno = and(...condiciones)
	return sql`exists (
		select 1
		from ${ventaItems} vi
		inner join ${presentacionesProducto} pp on pp.id = vi."presentacionId"
		inner join ${productos} p on p.id = pp."productoId"
		where ${whereInterno}
	)`
}

export function construirWhereVentas(filtros: FiltrosReporte, contexto: ContextoReportes): SQL | undefined {
	const condiciones: SQL[] = []

	// CAJERO solo ve sus propias ventas.
	if (contexto.rol === 'CAJERO') {
		condiciones.push(eq(ventas.usuarioId, contexto.usuarioId))
	} else if (filtros.usuarioId) {
		condiciones.push(eq(ventas.usuarioId, filtros.usuarioId))
	}

	if (filtros.fechaInicio) condiciones.push(gte(ventas.fecha, filtros.fechaInicio))
	if (filtros.fechaFin) condiciones.push(lte(ventas.fecha, filtros.fechaFin))
	if (filtros.metodoPago) condiciones.push(eq(ventas.metodoPago, filtros.metodoPago))
	if (filtros.estado) condiciones.push(eq(ventas.estado, filtros.estado))
	if (filtros.clienteId) condiciones.push(eq(ventas.clienteId, filtros.clienteId))

	const busqueda = condicionBusquedaVentas(filtros.busqueda)
	if (busqueda) condiciones.push(busqueda)

	const productoRelacionado = condicionProductoRelacionado(filtros)
	if (productoRelacionado) condiciones.push(productoRelacionado)

	return condiciones.length > 0 ? and(...condiciones) : undefined
}

function resumenVacio(): ResumenVentas {
	return {
		cantidadVentas: 0,
		cantidadCompletadas: 0,
		cantidadAnuladas: 0,
		subtotal: 0,
		descuento: 0,
		impuesto: 0,
		total: 0,
		ticketPromedio: 0,
		efectivoRecibido: 0,
		cambio: 0,
	}
}

export async function filtrarVentas(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
): Promise<ResultadoFiltrarVentas> {
	const where = construirWhereVentas(filtros, contexto)
	const porPagina = filtros.limite
	const pagina = Math.max(1, filtros.pagina)

	const columnaOrden =
		filtros.ordenarPor === 'numero'
			? ventas.numero
			: filtros.ordenarPor === 'total'
				? ventas.total
				: ventas.fecha
	const orden = filtros.orden === 'asc' ? asc(columnaOrden) : desc(columnaOrden)
	const ordenSecundario = filtros.orden === 'asc' ? asc(ventas.numero) : desc(ventas.numero)

	const [conteo] = await baseDatos
		.select({ total: countDistinct(ventas.id) })
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)

	const total = Number(conteo?.total ?? 0)
	const totalPaginas = Math.max(1, Math.ceil(total / porPagina))
	const paginaSegura = Math.min(pagina, totalPaginas)
	const offset = (paginaSegura - 1) * porPagina

	const filas = await baseDatos
		.select({
			id: ventas.id,
			numero: ventas.numero,
			fecha: ventas.fecha,
			estado: ventas.estado,
			metodoPago: ventas.metodoPago,
			subtotal: ventas.subtotal,
			descuento: ventas.descuento,
			impuesto: ventas.impuesto,
			total: ventas.total,
			efectivoRecibido: ventas.efectivoRecibido,
			cambio: ventas.cambio,
			usuarioId: ventas.usuarioId,
			usuario: usuarios.nombre,
			clienteId: ventas.clienteId,
			cliente: clientes.nombre,
			nitReceptor: ventas.nitReceptor,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.orderBy(orden, ordenSecundario)
		.limit(porPagina)
		.offset(offset)

	const [res] = await baseDatos
		.select({
			cantidadVentas: sql<number>`count(*) filter (where ${ventas.estado} = 'COMPLETADA')`,
			cantidadCompletadas: sql<number>`count(*) filter (where ${ventas.estado} = 'COMPLETADA')`,
			cantidadAnuladas: sql<number>`count(*) filter (where ${ventas.estado} = 'ANULADA')`,
			subtotal: sql<number>`coalesce(sum(${ventas.subtotal}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
			descuento: sql<number>`coalesce(sum(${ventas.descuento}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
			impuesto: sql<number>`coalesce(sum(${ventas.impuesto}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
			total: sql<number>`coalesce(sum(${ventas.total}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
			efectivoRecibido: sql<number>`coalesce(sum(${ventas.efectivoRecibido}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
			cambio: sql<number>`coalesce(sum(${ventas.cambio}) filter (where ${ventas.estado} = 'COMPLETADA'), 0)`,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)

	const resumenBase = resumenVacio()
	const cantidadCompletadas = Number(res?.cantidadCompletadas ?? 0)
	const totalCompletado = numero(res?.total)
	const resumen: ResumenVentas = {
		...resumenBase,
		cantidadVentas: cantidadCompletadas,
		cantidadCompletadas,
		cantidadAnuladas: Number(res?.cantidadAnuladas ?? 0),
		subtotal: redondear(numero(res?.subtotal)),
		descuento: redondear(numero(res?.descuento)),
		impuesto: redondear(numero(res?.impuesto)),
		total: redondear(totalCompletado),
		ticketPromedio: cantidadCompletadas > 0 ? redondear(totalCompletado / cantidadCompletadas) : 0,
		efectivoRecibido: redondear(numero(res?.efectivoRecibido)),
		cambio: redondear(numero(res?.cambio)),
	}

	return {
		filas,
		total,
		pagina: paginaSegura,
		porPagina,
		totalPaginas,
		resumen,
	}
}

export type FilaVentasPorPeriodo = {
	periodo: string
	cantidadVentas: number
	subtotal: number
	descuento: number
	impuesto: number
	total: number
	ticketPromedio: number
}

export async function ventasPorPeriodo(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
	agrupacion: 'dia' | 'semana' | 'mes',
): Promise<FilaVentasPorPeriodo[]> {
	const where = construirWhereVentas({ ...filtros, estado: filtros.estado ?? 'COMPLETADA' }, contexto)
	const trunc = agrupacion === 'mes' ? 'month' : agrupacion === 'semana' ? 'week' : 'day'
	const etiquetaPeriodo = sql<string>`to_char(date_trunc(${sql.raw(`'${trunc}'`)}, ${ventas.fecha}), 'YYYY-MM-DD')`

	const filas = await baseDatos
		.select({
			periodo: etiquetaPeriodo,
			cantidadVentas: sql<number>`count(*)`,
			subtotal: sql<number>`coalesce(sum(${ventas.subtotal}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventas.descuento}), 0)`,
			impuesto: sql<number>`coalesce(sum(${ventas.impuesto}), 0)`,
			total: sql<number>`coalesce(sum(${ventas.total}), 0)`,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.groupBy(etiquetaPeriodo)
		.orderBy(asc(etiquetaPeriodo))

	return filas.map((fila) => {
		const cantidad = Number(fila.cantidadVentas ?? 0)
		const total = numero(fila.total)
		return {
			periodo: String(fila.periodo),
			cantidadVentas: cantidad,
			subtotal: redondear(numero(fila.subtotal)),
			descuento: redondear(numero(fila.descuento)),
			impuesto: redondear(numero(fila.impuesto)),
			total: redondear(total),
			ticketPromedio: cantidad > 0 ? redondear(total / cantidad) : 0,
		}
	})
}

export type FilaVentasPorMetodoPago = {
	metodoPago: string
	cantidadVentas: number
	total: number
	// breakdown para MIXTO desde pagos
	desglosePagos: { metodoPago: string; monto: number }[]
}

export async function ventasPorMetodoPago(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
): Promise<FilaVentasPorMetodoPago[]> {
	const where = construirWhereVentas({ ...filtros, estado: filtros.estado ?? 'COMPLETADA' }, contexto)

	const filas = await baseDatos
		.select({
			metodoPago: ventas.metodoPago,
			cantidadVentas: sql<number>`count(*)`,
			total: sql<number>`coalesce(sum(${ventas.total}), 0)`,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.groupBy(ventas.metodoPago)
		.orderBy(asc(ventas.metodoPago))

	// Desglose real de pagos para ventas MIXTO (no infla totales; es detalle).
	const whereMixto = construirWhereVentas(
		{ ...filtros, estado: filtros.estado ?? 'COMPLETADA', metodoPago: 'MIXTO' },
		contexto,
	)
	const desglose = await baseDatos
		.select({
			metodoPago: pagos.metodoPago,
			monto: sql<number>`coalesce(sum(${pagos.monto}), 0)`,
		})
		.from(pagos)
		.innerJoin(ventas, eq(ventas.id, pagos.ventaId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(whereMixto)
		.groupBy(pagos.metodoPago)
		.orderBy(asc(pagos.metodoPago))

	const desgloseMixto = desglose.map((d) => ({ metodoPago: String(d.metodoPago), monto: redondear(numero(d.monto)) }))

	return filas.map((fila) => ({
		metodoPago: String(fila.metodoPago),
		cantidadVentas: Number(fila.cantidadVentas ?? 0),
		total: redondear(numero(fila.total)),
		desglosePagos: String(fila.metodoPago) === 'MIXTO' ? desgloseMixto : [],
	}))
}

export type FilaVentasPorUsuario = {
	usuarioId: string
	usuario: string
	cantidadVentas: number
	subtotal: number
	descuento: number
	total: number
	ticketPromedio: number
}

export async function ventasPorUsuario(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
): Promise<FilaVentasPorUsuario[]> {
	const where = construirWhereVentas({ ...filtros, estado: filtros.estado ?? 'COMPLETADA' }, contexto)
	const filas = await baseDatos
		.select({
			usuarioId: ventas.usuarioId,
			usuario: usuarios.nombre,
			cantidadVentas: sql<number>`count(*)`,
			subtotal: sql<number>`coalesce(sum(${ventas.subtotal}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventas.descuento}), 0)`,
			total: sql<number>`coalesce(sum(${ventas.total}), 0)`,
		})
		.from(ventas)
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(ventas.usuarioId, usuarios.nombre)
		.orderBy(desc(sql`coalesce(sum(${ventas.total}), 0)`), asc(usuarios.nombre))

	return filas.map((fila) => {
		const cantidad = Number(fila.cantidadVentas ?? 0)
		const total = numero(fila.total)
		return {
			usuarioId: String(fila.usuarioId),
			usuario: String(fila.usuario),
			cantidadVentas: cantidad,
			subtotal: redondear(numero(fila.subtotal)),
			descuento: redondear(numero(fila.descuento)),
			total: redondear(total),
			ticketPromedio: cantidad > 0 ? redondear(total / cantidad) : 0,
		}
	})
}

export type FilaVentasPorCliente = {
	clienteId: string | null
	cliente: string
	nitReceptor: string | null
	cantidadVentas: number
	total: number
}

export async function ventasPorCliente(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
): Promise<FilaVentasPorCliente[]> {
	const where = construirWhereVentas({ ...filtros, estado: filtros.estado ?? 'COMPLETADA' }, contexto)
	const nombreCliente = sql<string>`coalesce(${clientes.nombre}, ${ventas.nombreReceptor}, 'CF')`
	const nit = sql<string | null>`coalesce(${ventas.nitReceptor}, 'CF')`

	const filas = await baseDatos
		.select({
			clienteId: ventas.clienteId,
			cliente: nombreCliente,
			nitReceptor: nit,
			cantidadVentas: sql<number>`count(*)`,
			total: sql<number>`coalesce(sum(${ventas.total}), 0)`,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.groupBy(ventas.clienteId, nombreCliente, nit)
		.orderBy(desc(sql`coalesce(sum(${ventas.total}), 0)`))

	return filas.map((fila) => ({
		clienteId: fila.clienteId ? String(fila.clienteId) : null,
		cliente: String(fila.cliente),
		nitReceptor: fila.nitReceptor ? String(fila.nitReceptor) : null,
		cantidadVentas: Number(fila.cantidadVentas ?? 0),
		total: redondear(numero(fila.total)),
	}))
}

function whereItemsVenta(filtros: FiltrosReporte, contexto: ContextoReportes): SQL | undefined {
	// Para reportes por ítem/producto, el filtro de fecha/estado aplica sobre la venta.
	const condiciones: SQL[] = []
	if (contexto.rol === 'CAJERO') {
		condiciones.push(eq(ventas.usuarioId, contexto.usuarioId))
	} else if (filtros.usuarioId) {
		condiciones.push(eq(ventas.usuarioId, filtros.usuarioId))
	}
	if (filtros.fechaInicio) condiciones.push(gte(ventas.fecha, filtros.fechaInicio))
	if (filtros.fechaFin) condiciones.push(lte(ventas.fecha, filtros.fechaFin))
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

export type FilaVentaProducto = {
	productoId: string
	producto: string
	presentacionId: string
	presentacion: string
	categoria: string | null
	laboratorio: string | null
	cantidad: number
	subtotal: number
	descuento: number
	total: number
	numeroVentas: number
}

export async function productosMasVendidos(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
	limite = 20,
	orden: 'cantidad' | 'ingreso' = 'cantidad',
): Promise<FilaVentaProducto[]> {
	const where = whereItemsVenta(filtros, contexto)
	const columnasAgrupadas = {
		productoId: productos.id,
		producto: productos.nombre,
		presentacionId: presentacionesProducto.id,
		presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
		categoria: categorias.nombre,
		laboratorio: laboratorios.nombre,
		cantidad: sql<number>`coalesce(sum(${ventaItems.cantidad}), 0)`,
		subtotal: sql<number>`coalesce(sum(${ventaItems.subtotal} + ${ventaItems.descuento}), 0)`,
		descuento: sql<number>`coalesce(sum(${ventaItems.descuento}), 0)`,
		total: sql<number>`coalesce(sum(${ventaItems.subtotal}), 0)`,
		numeroVentas: sql<number>`count(distinct ${ventas.id})`,
	}
	const filas = await baseDatos
		.select(columnasAgrupadas)
		.from(ventaItems)
		.innerJoin(ventas, eq(ventas.id, ventaItems.ventaId))
		.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
		.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
		.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
		.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
		.leftJoin(categorias, eq(categorias.id, productos.categoriaId))
		.leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(
			productos.id,
			productos.nombre,
			presentacionesProducto.id,
			tiposPresentacion.nombre,
			unidadesMedida.abreviatura,
			categorias.nombre,
			laboratorios.nombre,
		)
		.orderBy(
			orden === 'ingreso'
				? desc(sql`coalesce(sum(${ventaItems.subtotal}), 0)`)
				: desc(sql`coalesce(sum(${ventaItems.cantidad}), 0)`),
			asc(productos.nombre),
		)
		.limit(Math.max(1, Math.min(200, limite)))

	return filas.map((fila) => ({
		productoId: String(fila.productoId),
		producto: String(fila.producto),
		presentacionId: String(fila.presentacionId),
		presentacion: String(fila.presentacion),
		categoria: fila.categoria ? String(fila.categoria) : null,
		laboratorio: fila.laboratorio ? String(fila.laboratorio) : null,
		cantidad: Number(fila.cantidad ?? 0),
		subtotal: redondear(numero(fila.subtotal)),
		descuento: redondear(numero(fila.descuento)),
		total: redondear(numero(fila.total)),
		numeroVentas: Number(fila.numeroVentas ?? 0),
	}))
}

export async function productosMenosVendidos(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
	limite = 20,
): Promise<FilaVentaProducto[]> {
	const where = whereItemsVenta(filtros, contexto)
	const filas = await baseDatos
		.select({
			productoId: productos.id,
			producto: productos.nombre,
			presentacionId: presentacionesProducto.id,
			presentacion: sql<string>`concat(${tiposPresentacion.nombre}, ' ', ${unidadesMedida.abreviatura})`,
			categoria: categorias.nombre,
			laboratorio: laboratorios.nombre,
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
		.leftJoin(categorias, eq(categorias.id, productos.categoriaId))
		.leftJoin(laboratorios, eq(laboratorios.id, productos.laboratorioId))
		.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(where)
		.groupBy(
			productos.id,
			productos.nombre,
			presentacionesProducto.id,
			tiposPresentacion.nombre,
			unidadesMedida.abreviatura,
			categorias.nombre,
			laboratorios.nombre,
		)
		.orderBy(asc(sql`coalesce(sum(${ventaItems.cantidad}), 0)`), asc(productos.nombre))
		.limit(Math.max(1, Math.min(200, limite)))

	return filas.map((fila) => ({
		productoId: String(fila.productoId),
		producto: String(fila.producto),
		presentacionId: String(fila.presentacionId),
		presentacion: String(fila.presentacion),
		categoria: fila.categoria ? String(fila.categoria) : null,
		laboratorio: fila.laboratorio ? String(fila.laboratorio) : null,
		cantidad: Number(fila.cantidad ?? 0),
		subtotal: redondear(numero(fila.subtotal)),
		descuento: redondear(numero(fila.descuento)),
		total: redondear(numero(fila.total)),
		numeroVentas: Number(fila.numeroVentas ?? 0),
	}))
}

export type FilaCierre = {
	dia: string
	usuarioId: string | null
	usuario: string | null
	metodoPago: string
	cantidadVentas: number
	subtotal: number
	descuento: number
	total: number
	efectivoRecibido: number
	cambio: number
}

export async function cierres(
	filtros: FiltrosReporte,
	contexto: ContextoReportes,
	agruparPor: { dia?: boolean; usuario?: boolean; metodoPago?: boolean },
): Promise<FilaCierre[]> {
	const where = construirWhereVentas({ ...filtros, estado: filtros.estado ?? 'COMPLETADA' }, contexto)
	const porDia = agruparPor.dia !== false
	const porUsuario = agruparPor.usuario === true
	const porMetodo = agruparPor.metodoPago !== false

	const seleccionDia = porDia ? sql<string>`to_char(date_trunc('day', ${ventas.fecha}), 'YYYY-MM-DD')` : sql<string>`'Todos'`
	const seleccionUsuarioId = porUsuario ? ventas.usuarioId : sql<string | null>`null`
	const seleccionUsuario = porUsuario ? usuarios.nombre : sql<string | null>`null`
	const seleccionMetodo = porMetodo ? ventas.metodoPago : sql<string>`'TODOS'`

	const groupBy: SQL[] = []
	if (porDia) groupBy.push(sql`date_trunc('day', ${ventas.fecha})`)
	if (porUsuario) groupBy.push(sql`${ventas.usuarioId}`, sql`${usuarios.nombre}`)
	if (porMetodo) groupBy.push(sql`${ventas.metodoPago}`)

	const filas = await baseDatos
		.select({
			dia: seleccionDia,
			usuarioId: seleccionUsuarioId,
			usuario: seleccionUsuario,
			metodoPago: seleccionMetodo,
			cantidadVentas: sql<number>`count(*)`,
			subtotal: sql<number>`coalesce(sum(${ventas.subtotal}), 0)`,
			descuento: sql<number>`coalesce(sum(${ventas.descuento}), 0)`,
			total: sql<number>`coalesce(sum(${ventas.total}), 0)`,
			efectivoRecibido: sql<number>`coalesce(sum(${ventas.efectivoRecibido}), 0)`,
			cambio: sql<number>`coalesce(sum(${ventas.cambio}), 0)`,
		})
		.from(ventas)
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.where(where)
		.groupBy(...groupBy)
		.orderBy(desc(sql`1`))

	// Orden estable en JS para evitar complejidad SQL.
	const resultado = filas.map((fila) => ({
		dia: String(fila.dia),
		usuarioId: fila.usuarioId ? String(fila.usuarioId) : null,
		usuario: fila.usuario ? String(fila.usuario) : null,
		metodoPago: String(fila.metodoPago),
		cantidadVentas: Number(fila.cantidadVentas ?? 0),
		subtotal: redondear(numero(fila.subtotal)),
		descuento: redondear(numero(fila.descuento)),
		total: redondear(numero(fila.total)),
		efectivoRecibido: redondear(numero(fila.efectivoRecibido)),
		cambio: redondear(numero(fila.cambio)),
	}))

	resultado.sort((a, b) => {
		if (a.dia !== b.dia) return a.dia < b.dia ? 1 : -1
		const ua = a.usuario ?? ''
		const ub = b.usuario ?? ''
		if (ua !== ub) return ua.localeCompare(ub)
		return a.metodoPago.localeCompare(b.metodoPago)
	})
	return resultado
}
