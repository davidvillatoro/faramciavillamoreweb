import { requerirRol } from '#lib/server/permisos.js'
import { productosMasVendidos, productosMenosVendidos } from '#lib/server/reportes.js'
import { productosSinMovimiento, ventasPorCategoria, ventasPorLaboratorio, ventasPorPresentacion, ventasPorLote } from '#lib/server/reportes/ventas.js'
import { filtrosDesdeUrl } from '#lib/validacion/reportes.js'
import type { PageServerLoad } from './$types'

function leerLimiteProductos(valor: string | null): number {
	if (!valor) return 50
	const n = Number(valor)
	if (!Number.isInteger(n)) return 50
	if ([10, 25, 50, 100].includes(n)) return n
	return 50
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN'])
	const filtros = filtrosDesdeUrl(url)
	const contexto = { rol: usuario.rol, usuarioId: usuario.id }
	if (contexto.rol === 'CAJERO') filtros.usuarioId = usuario.id
	const limiteProductos = leerLimiteProductos(url.searchParams.get('limite'))
	const ordenProductos = filtros.ordenProductos ?? 'cantidad'

	const [masVendidos, menosVendidos, sinMovimiento, porCategoria, porLaboratorio, porPresentacion, porLote] = await Promise.all([
		productosMasVendidos(filtros, contexto, limiteProductos, ordenProductos),
		productosMenosVendidos(filtros, contexto, 50),
		productosSinMovimiento(filtros, contexto),
		ventasPorCategoria(filtros, contexto),
		ventasPorLaboratorio(filtros, contexto),
		ventasPorPresentacion(filtros, contexto),
		ventasPorLote(filtros, contexto),
	])

	return {
		filtros: { ...Object.fromEntries(url.searchParams.entries()), limite: String(limiteProductos), ordenProductos },
		masVendidos,
		menosVendidos,
		sinMovimiento,
		porCategoria,
		porLaboratorio,
		porPresentacion,
		porLote,
		puedeExportar: true,
	}
}

