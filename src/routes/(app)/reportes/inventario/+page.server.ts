import { requerirRol } from '#lib/server/permisos.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import {
	stockPorProducto,
	stockPorPresentacion,
	stockPorLote,
	stockBajo,
	stockCero,
	productosSinInventario,
	lotesProximos,
	lotesVencidos,
	ordenFEFO,
	valorInventario,
	existenciasPorCategoria,
} from '#lib/server/reportes/inventario.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])
	const filtros = filtrosDesdeUrl(url)
	const puedeVerCostos = usuario.rol !== 'CAJERO'

	const [porProducto, porPresentacion, porLote, bajos, ceros, sinInventario, proximos7, proximos30, vencidos, fefo, valor, porCategoria] =
		await Promise.all([
			stockPorProducto(filtros),
			stockPorPresentacion(filtros),
			stockPorLote(filtros),
			stockBajo(filtros),
			stockCero(filtros),
			productosSinInventario(filtros),
			lotesProximos(filtros, 7),
			lotesProximos(filtros, 30),
			lotesVencidos(filtros),
			ordenFEFO(filtros),
			puedeVerCostos ? valorInventario(filtros) : Promise.resolve(null),
			existenciasPorCategoria(filtros),
		])

	return {
		filtros: Object.fromEntries(url.searchParams.entries()),
		porProducto,
		porPresentacion,
		porLote,
		bajos,
		ceros,
		sinInventario,
		proximos7,
		proximos30,
		vencidos,
		fefo,
		valor,
		porCategoria,
		puedeVerCostos,
		puedeExportar: usuario.rol === 'ADMIN' || usuario.rol === 'FARMACEUTICO',
	}
}
