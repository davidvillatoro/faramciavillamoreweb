import { error, fail } from '@sveltejs/kit'
import { anularVenta } from '#lib/server/ventas.js'
import { obtenerRecibo } from '#lib/server/recibos.js'
import { puedeAnularVenta, requerirPuedeAnularVenta, requerirRol } from '#lib/server/permisos.js'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, params }) => {
	const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])

	try {
		const recibo = await obtenerRecibo(params.id)
		if (usuario.rol !== 'ADMIN' && recibo.venta.usuarioId !== usuario.id) {
			error(403, 'No tienes permiso para ver esta venta.')
		}
		return {
			recibo,
			puedeAnular: puedeAnularVenta(usuario),
		}
	} catch (e) {
		if (e && typeof e === 'object' && 'status' in e && (e as { status: number }).status === 403) {
			throw e
		}
		const mensaje = e instanceof Error ? e.message : 'No se pudo cargar la venta.'
		error(404, mensaje)
	}
}

export const actions = {
	anular: async ({ locals, params }) => {
		requerirPuedeAnularVenta(locals.usuario)

		try {
			await anularVenta(params.id)
			return { exito: 'Venta anulada correctamente. El inventario fue repuesto.' }
		} catch (e) {
			const mensaje = e instanceof Error ? e.message : 'No se pudo anular la venta.'
			return fail(400, { error: mensaje })
		}
	},
} satisfies Actions
