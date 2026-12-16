import { requerirRol } from '#lib/server/permisos.js'
import { listarClientesVentas, listarUsuariosVentas, listarVentas } from '#lib/server/ventas.js'
import type { PageServerLoad } from './$types'

const POR_PAGINA = 20

function leerFechaInicio(valor: string | null): Date | undefined {
	if (!valor) return undefined
	const fecha = new Date(`${valor}T00:00:00.000`)
	return Number.isNaN(fecha.getTime()) ? undefined : fecha
}

function leerFechaFin(valor: string | null): Date | undefined {
	if (!valor) return undefined
	const fecha = new Date(`${valor}T23:59:59.999`)
	return Number.isNaN(fecha.getTime()) ? undefined : fecha
}

function leerEntero(valor: string | null): number | undefined {
	if (!valor) return undefined
	const numero = Number(valor)
	if (!Number.isInteger(numero)) return undefined
	return numero
}

function leerNumero(valor: string | null): number | undefined {
	if (!valor) return undefined
	const numero = Number(valor)
	return Number.isFinite(numero) ? numero : undefined
}

function leerMetodoPago(valor: string | null) {
	if (valor === 'EFECTIVO' || valor === 'TARJETA' || valor === 'TRANSFERENCIA' || valor === 'MIXTO') {
		return valor
	}
	return undefined
}

function leerEstado(valor: string | null) {
	if (valor === 'COMPLETADA' || valor === 'ANULADA' || valor === 'PENDIENTE' || valor === 'FACTURADA') {
		return valor
	}
	return undefined
}

function leerOrden(valor: string | null): 'fecha' | 'numero' | 'total' {
	if (valor === 'numero' || valor === 'total') return valor
	return 'fecha'
}

function leerDireccion(valor: string | null): 'asc' | 'desc' {
	return valor === 'asc' ? 'asc' : 'desc'
}

export const load: PageServerLoad = async ({ locals, url }) => {
	requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])

	const busqueda = url.searchParams.get('q')?.trim() ?? ''
	const fechaInicioTexto = url.searchParams.get('fechaInicio') ?? ''
	const fechaFinTexto = url.searchParams.get('fechaFin') ?? ''
	const numeroTexto = url.searchParams.get('numero') ?? ''
	const clienteId = url.searchParams.get('clienteId') ?? ''
	const usuarioId = url.searchParams.get('usuarioId') ?? ''
	const metodoPagoTexto = url.searchParams.get('metodoPago') ?? ''
	const estadoTexto = url.searchParams.get('estado') ?? ''
	const totalMinTexto = url.searchParams.get('totalMin') ?? ''
	const totalMaxTexto = url.searchParams.get('totalMax') ?? ''
	const ordenarPor = leerOrden(url.searchParams.get('ordenarPor'))
	const direccionOrden = leerDireccion(url.searchParams.get('direccion'))
	const pagina = Math.max(1, leerEntero(url.searchParams.get('pagina')) ?? 1)

	const [resultado, clientes, usuarios] = await Promise.all([
		listarVentas({
			busqueda,
			fechaInicio: leerFechaInicio(fechaInicioTexto),
			fechaFin: leerFechaFin(fechaFinTexto),
			numero: leerEntero(numeroTexto),
			clienteId: clienteId || undefined,
			usuarioId: usuarioId || undefined,
			metodoPago: leerMetodoPago(metodoPagoTexto),
			estado: leerEstado(estadoTexto),
			totalMin: leerNumero(totalMinTexto),
			totalMax: leerNumero(totalMaxTexto),
			pagina,
			porPagina: POR_PAGINA,
			ordenarPor,
			direccionOrden,
		}),
		listarClientesVentas(),
		listarUsuariosVentas(),
	])

	return {
		...resultado,
		clientes,
		usuarios,
		filtros: {
			busqueda,
			fechaInicio: fechaInicioTexto,
			fechaFin: fechaFinTexto,
			numero: numeroTexto,
			clienteId,
			usuarioId,
			metodoPago: metodoPagoTexto,
			estado: estadoTexto,
			totalMin: totalMinTexto,
			totalMax: totalMaxTexto,
			ordenarPor,
			direccion: direccionOrden,
		},
	}
}
