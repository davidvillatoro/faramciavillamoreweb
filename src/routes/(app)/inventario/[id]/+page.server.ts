import { error, fail } from '@sveltejs/kit'
import {
  ajustarInventario,
  listarInventario,
} from '#lib/server/inventario.js'
import { obtenerLote } from '#lib/server/lotes.js'
import {
  puedeModificar,
  requerirPuedeModificar,
} from '#lib/server/permisos.js'
import { validarAjusteInventario } from '#lib/validacion/inventario.js'
import type { Actions, PageServerLoad } from './$types'

const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

export const load: PageServerLoad = async ({ params, locals }) => {
  const lote = await obtenerLote(params.id).catch(() => null)

  if (!lote) {
    error(404, 'El lote no existe.')
  }

  const inventario = await listarInventario({
    loteId: params.id,
    porPagina: 100,
  })

  return {
    lote,
    inventarios: inventario.filas,
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  ajustar: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarAjusteInventario(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        ajusteAbierto: true,
        inventarioId: datos.inventarioId,
      })
    }

    const delta = datos.tipo === 'disminucion' ? -datos.cantidad : datos.cantidad

    try {
      await ajustarInventario({
        inventarioId: datos.inventarioId,
        delta,
        motivo: datos.motivo,
      })
    } catch (fallo) {
      return fail(400, {
        error: mensajeDeError(fallo),
        ajusteAbierto: true,
        inventarioId: datos.inventarioId,
      })
    }

    return { exito: 'Ajuste aplicado correctamente.' }
  },
} satisfies Actions
