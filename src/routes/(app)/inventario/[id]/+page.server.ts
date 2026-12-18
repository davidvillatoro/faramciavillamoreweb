import { error, fail } from '@sveltejs/kit'
import {
  ajustarInventario,
  listarAjustesPorLote,
  listarInventario,
} from '#lib/server/inventario.js'
import { actualizarLote, obtenerLote } from '#lib/server/lotes.js'
import {
  puedeModificar,
  requerirPuedeModificar,
} from '#lib/server/permisos.js'
import {
  validarAjusteInventario,
  validarEdicionLote,
} from '#lib/validacion/inventario.js'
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

  const [inventario, ajustes] = await Promise.all([
    listarInventario({
      loteId: params.id,
      porPagina: 100,
    }),
    listarAjustesPorLote(params.id),
  ])

  return {
    lote,
    inventarios: inventario.filas,
    ajustes,
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  ajustar: async ({ request, locals }) => {
    const usuario = requerirPuedeModificar(locals.usuario)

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
        usuarioId: usuario.id,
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

  actualizarLote: async ({ params, request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarEdicionLote(formData)

    if (
      Object.keys(errores).length > 0 ||
      !datos.fechaRecepcion ||
      !datos.fechaVencimiento
    ) {
      return fail(400, { errores, edicionAbierta: true })
    }

    try {
      await actualizarLote(params.id, {
        fechaRecepcion: datos.fechaRecepcion,
        fechaVencimiento: datos.fechaVencimiento,
        estado: datos.estado,
      })
    } catch (fallo) {
      return fail(400, {
        errores: {},
        error: mensajeDeError(fallo),
        edicionAbierta: true,
      })
    }

    return { exito: 'Lote actualizado correctamente.' }
  },
} satisfies Actions
