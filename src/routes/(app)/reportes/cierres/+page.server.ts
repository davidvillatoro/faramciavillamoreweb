import { requerirRol } from '#lib/server/permisos.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import { cierres } from '#lib/server/reportes.js'
import { listarUsuariosVentas } from '#lib/server/ventas.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }
	if (contexto.rol === 'CAJERO') filtros.usuarioId = usuario.id

	const puedeVerOtrosUsuarios = contexto.rol !== 'CAJERO'

	const [porDia, porUsuario, porMetodo, porDiaUsuarioMetodo, usuarios] = await Promise.all([
		cierres(filtros, contexto, { dia: true, usuario: false, metodoPago: false }),
		puedeVerOtrosUsuarios ? cierres(filtros, contexto, { dia: false, usuario: true, metodoPago: false }) : Promise.resolve([]),
		cierres(filtros, contexto, { dia: false, usuario: false, metodoPago: true }),
		cierres(filtros, contexto, { dia: true, usuario: puedeVerOtrosUsuarios, metodoPago: true }),
		puedeVerOtrosUsuarios ? listarUsuariosVentas() : Promise.resolve([{ id: usuario.id, nombre: usuario.nombre }]),
	])

	return {
		filtros: Object.fromEntries(url.searchParams.entries()),
		porDia,
		porUsuario,
		porMetodo,
		porDiaUsuarioMetodo,
		usuarios,
		puedeVerOtrosUsuarios,
		puedeExportar: contexto.rol === 'ADMIN' || contexto.rol === 'FARMACEUTICO',
	}
}
