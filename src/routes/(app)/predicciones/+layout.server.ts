import type { LayoutServerLoad } from './$types'
import { requerirAdmin } from '#lib/server/permisos.js'

// Igual que /reportes: toda la sección es solo ADMIN.
export const load: LayoutServerLoad = async ({ locals }) => {
  requerirAdmin(locals.usuario)
  return { usuario: locals.usuario }
}
