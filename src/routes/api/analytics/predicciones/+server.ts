import { json } from '@sveltejs/kit'
import {
  estadoUltimaCorrida,
  obtenerPronosticos,
  obtenerReorden,
} from '#lib/server/analytics.js'
import { requerirAdmin } from '#lib/server/permisos.js'
import type { RequestHandler } from './$types'

// GET /api/analytics/predicciones — solo ADMIN.
// Devuelve pronósticos (7/14/30), recomendaciones de reorden y la última corrida.
export const GET: RequestHandler = async ({ locals }) => {
  requerirAdmin(locals.usuario)

  const [pronosticos, reorden, corrida] = await Promise.all([
    obtenerPronosticos(),
    obtenerReorden(),
    estadoUltimaCorrida(),
  ])

  return json({ pronosticos, reorden, corrida })
}
