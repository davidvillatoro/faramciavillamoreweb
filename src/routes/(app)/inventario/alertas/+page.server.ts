import { fail } from '@sveltejs/kit'
import { listarAlertas, type TipoAlerta } from '#lib/server/alertas.js'
import {
  marcarLotesVencidos,
  marcarLotesVendidos,
} from '#lib/server/lotes.js'
import {
  puedeModificar,
  requerirPuedeModificar,
} from '#lib/server/permisos.js'
import type { Actions, PageServerLoad } from './$types'

const TIPOS: TipoAlerta[] = ['stockAgotado', 'stockBajo', 'proximoVencer', 'vencido', 'danoRetiro']
const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const resumen = await listarAlertas()
  const tipoTexto = url.searchParams.get('tipo')
  const tipo =
    tipoTexto && TIPOS.includes(tipoTexto as TipoAlerta)
      ? (tipoTexto as TipoAlerta)
      : null

  return {
    ...resumen,
    tipo,
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  marcarEstados: async ({ locals }) => {
    requerirPuedeModificar(locals.usuario)

    try {
      const vendidos = await marcarLotesVendidos()
      const vencidos = await marcarLotesVencidos()

      return {
        exito: `Estados actualizados: ${vendidos} lotes vendidos y ${vencidos} vencidos.`,
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
