import { requerirRol } from '#lib/server/permisos.js'
import { productosMasVendidos, productosMenosVendidos } from '#lib/server/reportes.js'
import { productosSinMovimiento, ventasPorCategoria, ventasPorLaboratorio, ventasPorPresentacion, ventasPorLote } from '#lib/server/reportes/ventas.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }
	if (contexto.rol === 'CAJERO') filtros.usuarioId = usuario.id

	const [masVendidos, menosVendidos, sinMovimiento, porCategoria, porLaboratorio, porPresentacion, porLote] = await Promise.all([
		productosMasVendidos(filtros, contexto, 50),
		productosMenosVendidos(filtros, contexto, 50),
		productosSinMovimiento(filtros, contexto),
		ventasPorCategoria(filtros, contexto),
		ventasPorLaboratorio(filtros, contexto),
		ventasPorPresentacion(filtros, contexto),
		ventasPorLote(filtros, contexto),
	])

	return {
		filtros: Object.fromEntries(url.searchParams.entries()),
		masVendidos,
		menosVendidos,
		sinMovimiento,
		porCategoria,
		porLaboratorio,
		porPresentacion,
		porLote,
		puedeExportar: contexto.rol === 'ADMIN' || contexto.rol === 'FARMACEUTICO',
	}
}
