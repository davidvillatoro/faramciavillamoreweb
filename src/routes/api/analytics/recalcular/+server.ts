import { error, json } from '@sveltejs/kit'
import {
  ErrorCorridaEnCurso,
  recalcularAnalytics,
} from '#lib/server/analytics.js'
import { requerirAdmin } from '#lib/server/permisos.js'
import type { RequestHandler } from './$types'

// POST /api/analytics/recalcular — solo ADMIN.
// Ejecuta el ETL completo y lo bitacora en analytics.etl_runs.
export const POST: RequestHandler = async ({ locals }) => {
  requerirAdmin(locals.usuario)

  try {
    const resultado = await recalcularAnalytics()
    return json({ ok: true, ...resultado })
  } catch (e) {
    const mensaje =
      e instanceof Error ? e.message : 'Error desconocido al recalcular.'

    if (e instanceof ErrorCorridaEnCurso) {
      throw error(409, mensaje)
    }

    throw error(500, mensaje)
  }
}
