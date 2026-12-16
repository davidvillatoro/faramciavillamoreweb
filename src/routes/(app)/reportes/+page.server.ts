import { requerirRol } from '#lib/server/permisos.js'
import { listarClientesVentas, listarUsuariosVentas } from '#lib/server/ventas.js'
import { filtrarVentas, ventasPorMetodoPago, ventasPorPeriodo, productosMasVendidos, cierres } from '#lib/server/reportes.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }

	// CAJERO: solo ventas propias (el builder también lo fuerza, pero lo dejamos explícito).
	if (contexto.rol === 'CAJERO') {
		filtros.usuarioId = usuario.id
	}

	const [resultadoVentas, porMetodoPago, porPeriodo, masVendidos, cierresDia, clientes, usuarios] = await Promise.all([
		filtrarVentas({ ...filtros, limite: 10, pagina: 1 }, contexto),
		ventasPorMetodoPago(filtros, contexto),
		ventasPorPeriodo(filtros, contexto, 'dia'),
		productosMasVendidos(filtros, contexto, 8),
		cierres(filtros, contexto, { dia: true, usuario: contexto.rol !== 'CAJERO', metodoPago: true }),
		listarClientesVentas(),
		contexto.rol === 'CAJERO' ? Promise.resolve([{ id: usuario.id, nombre: usuario.nombre }]) : listarUsuariosVentas(),
	])

	return {
		usuario,
		filtros: {
			fechaInicio: url.searchParams.get('fechaInicio') ?? '',
			fechaFin: url.searchParams.get('fechaFin') ?? '',
			rango: url.searchParams.get('rango') ?? '',
			metodoPago: url.searchParams.get('metodoPago') ?? '',
			estado: url.searchParams.get('estado') ?? '',
			usuarioId: contexto.rol === 'CAJERO' ? usuario.id : (url.searchParams.get('usuarioId') ?? ''),
			clienteId: url.searchParams.get('clienteId') ?? '',
			busqueda: url.searchParams.get('busqueda') ?? '',
		},
		resumen: resultadoVentas.resumen,
		ventasRecientes: resultadoVentas.filas,
		porMetodoPago,
		porPeriodo,
		masVendidos,
		cierresDia,
		clientes,
		usuarios,
		puedeVerCostos: contexto.rol !== 'CAJERO',
		puedeVerOtrosUsuarios: contexto.rol !== 'CAJERO',
		puedeExportar: contexto.rol === 'ADMIN' || contexto.rol === 'FARMACEUTICO',
	}
}
