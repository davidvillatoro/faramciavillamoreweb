import {
  corridaExitoDesactualizada,
  estadoUltimaCorrida,
  obtenerPronosticos,
  obtenerReorden,
  recalcularAnalytics,
} from '#lib/server/analytics.js'
import { requerirAdmin } from '#lib/server/permisos.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals }) => {
  requerirAdmin(locals.usuario)

  // Auto-recálculo (SPEC 16): si la última corrida EXITO tiene más de 24 h,
  // abrir la página dispara el ETL antes de mostrar los datos.
  if (await corridaExitoDesactualizada()) {
    try {
      await recalcularAnalytics()
    } catch {
      // Si falla (o hay una corrida en curso concurrente), se muestran los
      // datos anteriores; el estado de la última corrida revela el error.
    }
  }

  const [pronosticos, reorden, corrida] = await Promise.all([
    obtenerPronosticos(),
    obtenerReorden(),
    estadoUltimaCorrida(),
  ])

  return { pronosticos, reorden, corrida }
}
