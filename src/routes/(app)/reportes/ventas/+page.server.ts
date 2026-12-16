import { requerirRol } from '#lib/server/permisos.js'
import { listarClientesVentas, listarUsuariosVentas } from '#lib/server/ventas.js'
import { filtrarVentas, ventasPorMetodoPago, ventasPorPeriodo, ventasPorUsuario, ventasPorCliente } from '#lib/server/reportes.js'
import { ventasAnuladas } from '#lib/server/reportes/ventas.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }
	if (contexto.rol === 'CAJERO') filtros.usuarioId = usuario.id

	const [resultado, porMetodo, porDia, porMes, porUsuario, porCliente, anuladas, clientes, usuarios] = await Promise.all([
		filtrarVentas(filtros, contexto),
		ventasPorMetodoPago(filtros, contexto),
		ventasPorPeriodo(filtros, contexto, 'dia'),
		ventasPorPeriodo(filtros, contexto, 'mes'),
		contexto.rol === 'CAJERO' ? Promise.resolve([]) : ventasPorUsuario(filtros, contexto),
		ventasPorCliente(filtros, contexto),
		ventasAnuladas(filtros, contexto),
		listarClientesVentas(),
		contexto.rol === 'CAJERO' ? Promise.resolve([{ id: usuario.id, nombre: usuario.nombre }]) : listarUsuariosVentas(),
	])

	return {
		filtros: Object.fromEntries(url.searchParams.entries()),
		resumen: resultado.resumen,
		ventas: resultado,
		porMetodo,
		porDia,
		porMes,
		porUsuario,
		porCliente,
		anuladas,
		clientes,
		usuarios,
		puedeVerOtrosUsuarios: contexto.rol !== 'CAJERO',
		puedeExportar: contexto.rol === 'ADMIN' || contexto.rol === 'FARMACEUTICO',
	}
}
