import type { LayoutServerLoad } from './$types'
import { requerirAdmin } from '#lib/server/permisos.js'

export const load: LayoutServerLoad = async ({ locals }) => {
  requerirAdmin(locals.usuario)
  return { usuario: locals.usuario }
}
