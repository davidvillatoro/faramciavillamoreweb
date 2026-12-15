import { error } from '@sveltejs/kit'
import { obtenerVenta } from '#lib/server/ventas.js'
import { requerirRol } from '#lib/server/permisos.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, params }) => {
  requerirRol(locals.usuario, ['ADMIN', 'CAJERO', 'FARMACEUTICO'])

  try {
    const datos = await obtenerVenta(params.id)
    return datos
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'No se pudo cargar el recibo.'
    error(404, mensaje)
  }
}
