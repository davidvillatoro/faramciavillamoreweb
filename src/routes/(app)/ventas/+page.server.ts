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

function inicioDeHoy(): Date {
	const fecha = new Date()
	fecha.setHours(0, 0, 0, 0)
	return fecha
}

function finDeHoy(): Date {
	const fecha = new Date()
	fecha.setHours(23, 59, 59, 999)
	return fecha
}

function fechaIsoLocal(fecha: Date): string {
	const año = fecha.getFullYear()
	const mes = String(fecha.getMonth() + 1).padStart(2, '0')
	const dia = String(fecha.getDate()).padStart(2, '0')
	return `${año}-${mes}-${dia}`
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const esAdmin = usuario.rol === 'ADMIN'

	const busqueda = esAdmin ? (url.searchParams.get('q')?.trim() ?? '') : ''
	const fechaInicioTexto = esAdmin ? (url.searchParams.get('fechaInicio') ?? '') : fechaIsoLocal(inicioDeHoy())
	const fechaFinTexto = esAdmin ? (url.searchParams.get('fechaFin') ?? '') : fechaIsoLocal(finDeHoy())
	const numeroTexto = esAdmin ? (url.searchParams.get('numero') ?? '') : ''
	const clienteId = esAdmin ? (url.searchParams.get('clienteId') ?? '') : ''
	const usuarioId = esAdmin ? (url.searchParams.get('usuarioId') ?? '') : usuario.id
	const metodoPagoTexto = esAdmin ? (url.searchParams.get('metodoPago') ?? '') : ''
	const estadoTexto = esAdmin ? (url.searchParams.get('estado') ?? '') : ''
	const totalMinTexto = esAdmin ? (url.searchParams.get('totalMin') ?? '') : ''
	const totalMaxTexto = esAdmin ? (url.searchParams.get('totalMax') ?? '') : ''
	const ordenarPor = esAdmin ? leerOrden(url.searchParams.get('ordenarPor')) : 'fecha'
	const direccionOrden = esAdmin ? leerDireccion(url.searchParams.get('direccion')) : 'desc'
	const pagina = Math.max(1, leerEntero(url.searchParams.get('pagina')) ?? 1)

	const [resultado, clientes, usuarios] = await Promise.all([
		listarVentas({
			busqueda,
			fechaInicio: esAdmin ? leerFechaInicio(fechaInicioTexto) : inicioDeHoy(),
			fechaFin: esAdmin ? leerFechaFin(fechaFinTexto) : finDeHoy(),
			numero: esAdmin ? leerEntero(numeroTexto) : undefined,
			clienteId: esAdmin && clienteId ? clienteId : undefined,
			usuarioId: esAdmin ? (usuarioId || undefined) : usuario.id,
			metodoPago: esAdmin ? leerMetodoPago(metodoPagoTexto) : undefined,
			estado: esAdmin ? leerEstado(estadoTexto) : undefined,
			totalMin: esAdmin ? leerNumero(totalMinTexto) : undefined,
			totalMax: esAdmin ? leerNumero(totalMaxTexto) : undefined,
			pagina,
			porPagina: POR_PAGINA,
			ordenarPor,
			direccionOrden,
		}),
		esAdmin ? listarClientesVentas() : Promise.resolve([]),
		esAdmin ? listarUsuariosVentas() : Promise.resolve([]),
	])

	return {
		...resultado,
		clientes,
		usuarios,
		esAdmin,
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
