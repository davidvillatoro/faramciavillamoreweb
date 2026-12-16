export type MetodoPagoFiltro = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO' | 'CREDITO'
export type EstadoVentaFiltro = 'COMPLETADA' | 'ANULADA' | 'PENDIENTE' | 'FACTURADA'
export type RangoFechasPredefinido = 'hoy' | 'ayer' | 'ultimos_7_dias' | 'mes' | 'mes_anterior' | 'anio'

export type FiltrosReporteInput = {
	fechaInicio?: string
	fechaFin?: string
	rango?: string
	metodoPago?: string
	estado?: string
	usuarioId?: string
	clienteId?: string
	productoId?: string
	presentacionId?: string
	categoriaId?: string
	laboratorioId?: string
	busqueda?: string
	limite?: number | string
	pagina?: number | string
	ordenarPor?: string
	orden?: string
	ordenProductos?: string
}

export type OrdenProductos = 'cantidad' | 'ingreso'

export type FiltrosReporte = {
	fechaInicio?: Date
	fechaFin?: Date
	rango?: RangoFechasPredefinido
	metodoPago?: MetodoPagoFiltro
	estado?: EstadoVentaFiltro
	usuarioId?: string
	clienteId?: string
	productoId?: string
	presentacionId?: string
	categoriaId?: string
	laboratorioId?: string
	busqueda?: string
	limite: number
	pagina: number
	ordenarPor: string
	orden: 'asc' | 'desc'
	ordenProductos?: OrdenProductos
}

function textoOpcional(valor: unknown): string | undefined {
	if (typeof valor !== 'string') return undefined
	const texto = valor.trim()
	return texto === '' ? undefined : texto
}

function inicioDia(fecha: Date): Date {
	const copia = new Date(fecha)
	copia.setHours(0, 0, 0, 0)
	return copia
}

function finDia(fecha: Date): Date {
	const copia = new Date(fecha)
	copia.setHours(23, 59, 59, 999)
	return copia
}

function parsearFecha(valor: string | undefined, etiqueta: string): Date | undefined {
	const texto = textoOpcional(valor)
	if (!texto) return undefined

	const soloFecha = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(texto)
	let fecha: Date
	if (soloFecha) {
		const año = Number(soloFecha[1])
		const mes = Number(soloFecha[2]) - 1
		const dia = Number(soloFecha[3])
		fecha = new Date(año, mes, dia)
	} else {
		fecha = new Date(texto)
	}

	if (Number.isNaN(fecha.getTime())) {
		throw new Error(`${etiqueta} no es válida.`)
	}
	return fecha
}

export function resolverRangoFechas(rango: string | undefined): { fechaInicio?: Date; fechaFin?: Date; rango?: RangoFechasPredefinido } {
	const valor = textoOpcional(rango) as RangoFechasPredefinido | undefined
	if (!valor) return {}
	const hoy = new Date()
	const inicioHoy = inicioDia(hoy)
	const finHoy = finDia(hoy)

	switch (valor) {
		case 'hoy':
			return { fechaInicio: inicioHoy, fechaFin: finHoy, rango: valor }
		case 'ayer': {
			const ayer = new Date(inicioHoy)
			ayer.setDate(ayer.getDate() - 1)
			return { fechaInicio: inicioDia(ayer), fechaFin: finDia(ayer), rango: valor }
		}
		case 'ultimos_7_dias': {
			const inicio = new Date(inicioHoy)
			inicio.setDate(inicio.getDate() - 6)
			return { fechaInicio: inicio, fechaFin: finHoy, rango: valor }
		}
		case 'mes': {
			const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
			return { fechaInicio: inicioDia(inicio), fechaFin: finHoy, rango: valor }
		}
		case 'mes_anterior': {
			const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
			const fin = new Date(hoy.getFullYear(), hoy.getMonth(), 0)
			return { fechaInicio: inicioDia(inicio), fechaFin: finDia(fin), rango: valor }
		}
		case 'anio': {
			const inicio = new Date(hoy.getFullYear(), 0, 1)
			return { fechaInicio: inicioDia(inicio), fechaFin: finHoy, rango: valor }
		}
		default:
			return {}
	}
}

function leerMetodoPago(valor: string | undefined): MetodoPagoFiltro | undefined {
	const texto = textoOpcional(valor)
	if (!texto) return undefined
	if (['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'MIXTO', 'CREDITO'].includes(texto)) return texto as MetodoPagoFiltro
	throw new Error('El método de pago no es válido.')
}

function leerEstado(valor: string | undefined): EstadoVentaFiltro | undefined {
	const texto = textoOpcional(valor)
	if (!texto) return undefined
	if (['COMPLETADA', 'ANULADA', 'PENDIENTE', 'FACTURADA'].includes(texto)) return texto as EstadoVentaFiltro
	throw new Error('El estado no es válido.')
}

function leerOrdenProductos(valor: string | undefined): OrdenProductos | undefined {
	const texto = textoOpcional(valor)
	if (!texto) return undefined
	if (texto === 'cantidad' || texto === 'ingreso') return texto
	return undefined
}

function leerEnteroPositivo(valor: number | string | undefined, defecto: number, maximo: number): number {
	if (valor === undefined || valor === '') return defecto
	const numero = typeof valor === 'number' ? valor : Number(valor)
	if (!Number.isInteger(numero) || numero <= 0) return defecto
	return Math.min(numero, maximo)
}

function leerLimiteProductos(valor: number | string | undefined): number {
	if (valor === undefined || valor === '') return 50
	const numero = typeof valor === 'number' ? valor : Number(valor)
	if (!Number.isInteger(numero)) return 50
	if ([10, 25, 50, 100].includes(numero)) return numero
	return 50
}

export function validarFiltrosReporte(entrada: FiltrosReporteInput): FiltrosReporte {
	const rangoResuelto = resolverRangoFechas(entrada.rango)
	let fechaInicio = parsearFecha(entrada.fechaInicio, 'La fecha de inicio')
	let fechaFin = parsearFecha(entrada.fechaFin, 'La fecha de fin')

	if (!fechaInicio && rangoResuelto.fechaInicio) fechaInicio = rangoResuelto.fechaInicio
	if (!fechaFin && rangoResuelto.fechaFin) fechaFin = rangoResuelto.fechaFin

	if (fechaInicio) fechaInicio = inicioDia(fechaInicio)
	if (fechaFin) fechaFin = finDia(fechaFin)

	if (fechaInicio && fechaFin && fechaFin < fechaInicio) {
		throw new Error('La fecha de fin debe ser mayor o igual a la fecha de inicio.')
	}

	const orden = entrada.orden === 'asc' ? 'asc' : 'desc'
	const ordenarPor = textoOpcional(entrada.ordenarPor) ?? 'fecha'

	return {
		fechaInicio,
		fechaFin,
		rango: rangoResuelto.rango,
		metodoPago: leerMetodoPago(entrada.metodoPago),
		estado: leerEstado(entrada.estado),
		usuarioId: textoOpcional(entrada.usuarioId),
		clienteId: textoOpcional(entrada.clienteId),
		productoId: textoOpcional(entrada.productoId),
		presentacionId: textoOpcional(entrada.presentacionId),
		categoriaId: textoOpcional(entrada.categoriaId),
		laboratorioId: textoOpcional(entrada.laboratorioId),
		busqueda: textoOpcional(entrada.busqueda),
		limite: leerEnteroPositivo(entrada.limite, 20, 200),
		pagina: leerEnteroPositivo(entrada.pagina, 1, 100000),
		ordenarPor,
		orden,
		ordenProductos: leerOrdenProductos(entrada.ordenProductos),
	}
}

export function filtrosDesdeUrl(url: URL): FiltrosReporte {
	return validarFiltrosReporte({
		fechaInicio: url.searchParams.get('fechaInicio') ?? undefined,
		fechaFin: url.searchParams.get('fechaFin') ?? undefined,
		rango: url.searchParams.get('rango') ?? undefined,
		metodoPago: url.searchParams.get('metodoPago') ?? undefined,
		estado: url.searchParams.get('estado') ?? undefined,
		usuarioId: url.searchParams.get('usuarioId') ?? undefined,
		clienteId: url.searchParams.get('clienteId') ?? undefined,
		productoId: url.searchParams.get('productoId') ?? undefined,
		presentacionId: url.searchParams.get('presentacionId') ?? undefined,
		categoriaId: url.searchParams.get('categoriaId') ?? undefined,
		laboratorioId: url.searchParams.get('laboratorioId') ?? undefined,
		busqueda: url.searchParams.get('busqueda') ?? undefined,
		limite: url.searchParams.get('limite') ?? undefined,
		pagina: url.searchParams.get('pagina') ?? undefined,
		ordenarPor: url.searchParams.get('ordenarPor') ?? undefined,
		orden: url.searchParams.get('orden') ?? undefined,
		ordenProductos: url.searchParams.get('ordenProductos') ?? undefined,
	})
}
