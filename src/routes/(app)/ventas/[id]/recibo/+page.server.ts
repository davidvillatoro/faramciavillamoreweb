import { error } from '@sveltejs/kit'
import { obtenerRecibo } from '#lib/server/recibos.js'
import { requerirRol } from '#lib/server/permisos.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, params }) => {
  requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])

  try {
    const recibo = await obtenerRecibo(params.id)
    return { recibo }
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'No se pudo cargar el recibo.'
    error(404, mensaje)
  }
}
