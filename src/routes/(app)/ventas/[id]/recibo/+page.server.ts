import { error } from '@sveltejs/kit'
import { obtenerRecibo } from '#lib/server/recibos.js'
import { requerirRol } from '#lib/server/permisos.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, params }) => {
  const usuario = requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])

  try {
    const recibo = await obtenerRecibo(params.id)
    if (usuario.rol !== 'ADMIN' && recibo.venta.usuarioId !== usuario.id) {
      error(403, 'No tienes permiso para ver esta venta.')
    }
    return { recibo }
  } catch (e) {
    if (e && typeof e === 'object' && 'status' in e && (e as { status: number }).status === 403) {
      throw e
    }
    const mensaje = e instanceof Error ? e.message : 'No se pudo cargar el recibo.'
    error(404, mensaje)
  }
}
