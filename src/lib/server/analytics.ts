import { randomUUID } from 'node:crypto'
import { and, asc, desc, eq, gt, lte, sql, type SQL } from 'drizzle-orm'
import { baseDatos } from './db.js'
import { presentacionesProducto, productos, tiposPresentacion } from '../../schema.js'
import {
  demandForecasts,
  etlRuns,
  reorderRecommendations,
} from '../../schema-analytics.js'

// ============ Constantes del cálculo (SPEC 16) ============
// Son constantes a propósito: no hay tabla de parámetros editable.
export const LEAD_TIME_DIAS = 7
export const VENTANA_DIAS = 30
export const Z_SEGURIDAD = 1.65
export const TAMANO_LOTE = 100
export const DIAS_VENCIMIENTO_ALERTA = 90
export const FRECUENCIA_RECALCULO_MS = 24 * 60 * 60 * 1000 // 24 h
// Si hay una corrida EN_CURSO más vieja que esto, se considera abandonada.
export const TOLERANCIA_EN_CURSO_MS = 10 * 60 * 1000 // 10 min

export type CorridaEtl = typeof etlRuns.$inferSelect
export type Pronostico = typeof demandForecasts.$inferSelect
export type RecomendacionReorden = typeof reorderRecommendations.$inferSelect

export type ResultadoRecalculo = {
  corridaId: string
  filasHistorial: number
  presentacionesProcesadas: number
  filasProcesadas: number
}

// Se lanza cuando ya hay una corrida EN_CURSO reciente (doble clic).
export class ErrorCorridaEnCurso extends Error {}

async function ejecutarFuncionConteo(consulta: SQL): Promise<number> {
  const resultado = await baseDatos.execute(consulta)
  const fila = resultado.rows[0]
  return Number(fila?.filas ?? 0)
}

function dividirEnLotes<T>(elementos: T[], tamano: number): T[][] {
  const lotes: T[][] = []
  for (let i = 0; i < elementos.length; i += tamano) {
    lotes.push(elementos.slice(i, i + tamano))
  }
  return lotes
}

// Presentaciones elegibles: producto activo, no servicio y presentación activa.
async function obtenerPresentacionesElegibles(): Promise<string[]> {
  const filas = await baseDatos
    .select({ id: presentacionesProducto.id })
    .from(presentacionesProducto)
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .where(
      and(
        eq(productos.activo, true),
        eq(productos.esServicio, false),
        eq(presentacionesProducto.activo, true),
      ),
    )

  return filas.map((fila) => fila.id)
}

// Ejecuta el ETL completo de forma idempotente y lo bitacora en etl_runs.
// Rechaza si ya hay una corrida reciente EN_CURSO (doble clic).
export async function recalcularAnalytics(): Promise<ResultadoRecalculo> {
  const limite = new Date(Date.now() - TOLERANCIA_EN_CURSO_MS)

  const [enCurso] = await baseDatos
    .select({ id: etlRuns.id })
    .from(etlRuns)
    .where(and(eq(etlRuns.estado, 'EN_CURSO'), gt(etlRuns.inicioEn, limite)))
    .limit(1)

  if (enCurso) {
    throw new ErrorCorridaEnCurso(
      'Ya hay un recálculo en curso. Espera unos segundos e inténtalo de nuevo.',
    )
  }

  // Corridas colgadas por un crash: se cierran como ERROR para no bloquear.
  await baseDatos
    .update(etlRuns)
    .set({
      estado: 'ERROR',
      finEn: new Date(),
      mensaje: 'Corrida abandonada (sin finalizar).',
    })
    .where(and(eq(etlRuns.estado, 'EN_CURSO'), lte(etlRuns.inicioEn, limite)))

  const corridaId = randomUUID()
  await baseDatos.insert(etlRuns).values({
    id: corridaId,
    tipo: 'COMPLETO',
    estado: 'EN_CURSO',
    inicioEn: new Date(),
  })

  try {
    const filasHistorial = await ejecutarFuncionConteo(
      sql`SELECT analytics.consolidar_historial() AS filas`,
    )

    const presentaciones = await obtenerPresentacionesElegibles()
    let filasPronosticos = 0
    let filasReorden = 0

    for (const lote of dividirEnLotes(presentaciones, TAMANO_LOTE)) {
      // Ojo: drizzle expande los arrays en parámetros sueltos, por eso se
      // reconstruyen con ARRAY[...] en lugar de pasar ${lote} directo.
      filasPronosticos += await ejecutarFuncionConteo(
        sql`SELECT analytics.calcular_pronosticos(ARRAY[${sql.join(lote, sql`, `)}]::text[]) AS filas`,
      )
      filasReorden += await ejecutarFuncionConteo(
        sql`SELECT analytics.calcular_reorden(ARRAY[${sql.join(lote, sql`, `)}]::text[], ${VENTANA_DIAS}, ${LEAD_TIME_DIAS}, ${Z_SEGURIDAD}) AS filas`,
      )
    }

    const filasProcesadas = filasHistorial + filasPronosticos + filasReorden

    await baseDatos
      .update(etlRuns)
      .set({
        estado: 'EXITO',
        finEn: new Date(),
        filasProcesadas,
        mensaje: `${presentaciones.length} presentaciones procesadas`,
      })
      .where(eq(etlRuns.id, corridaId))

    return {
      corridaId,
      filasHistorial,
      presentacionesProcesadas: presentaciones.length,
      filasProcesadas,
    }
  } catch (error) {
    await baseDatos
      .update(etlRuns)
      .set({
        estado: 'ERROR',
        finEn: new Date(),
        mensaje: error instanceof Error ? error.message : 'Error desconocido',
      })
      .where(eq(etlRuns.id, corridaId))

    throw error
  }
}

export type PronosticoConNombres = {
  pronostico: Pronostico
  nombreProducto: string
  nombreTipoPresentacion: string
}

export async function obtenerPronosticos(): Promise<PronosticoConNombres[]> {
  return baseDatos
    .select({
      pronostico: demandForecasts,
      nombreProducto: productos.nombre,
      nombreTipoPresentacion: tiposPresentacion.nombre,
    })
    .from(demandForecasts)
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, demandForecasts.presentacionId),
    )
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .orderBy(
      asc(demandForecasts.presentacionId),
      asc(demandForecasts.horizonteDias),
    )
}

export type ReordenConNombres = {
  recomendacion: RecomendacionReorden
  nombreProducto: string
  nombreTipoPresentacion: string
}

export async function obtenerReorden(): Promise<ReordenConNombres[]> {
  return baseDatos
    .select({
      recomendacion: reorderRecommendations,
      nombreProducto: productos.nombre,
      nombreTipoPresentacion: tiposPresentacion.nombre,
    })
    .from(reorderRecommendations)
    .innerJoin(
      presentacionesProducto,
      eq(presentacionesProducto.id, reorderRecommendations.presentacionId),
    )
    .innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
    .innerJoin(
      tiposPresentacion,
      eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId),
    )
    .orderBy(
      desc(reorderRecommendations.requiereReorden),
      asc(productos.nombre),
      asc(tiposPresentacion.nombre),
    )
}

// Última corrida registrada (de cualquier estado), para mostrar en la UI.
export async function estadoUltimaCorrida(): Promise<CorridaEtl | null> {
  const [fila] = await baseDatos
    .select()
    .from(etlRuns)
    .orderBy(desc(etlRuns.inicioEn))
    .limit(1)

  return fila ?? null
}

// true si la última corrida EXITO no existe o tiene más de 24 h.
export async function corridaExitoDesactualizada(): Promise<boolean> {
  const [fila] = await baseDatos
    .select({ finEn: etlRuns.finEn })
    .from(etlRuns)
    .where(eq(etlRuns.estado, 'EXITO'))
    .orderBy(desc(etlRuns.inicioEn))
    .limit(1)

  if (!fila || !fila.finEn) return true

  return Date.now() - new Date(fila.finEn).getTime() > FRECUENCIA_RECALCULO_MS
}
