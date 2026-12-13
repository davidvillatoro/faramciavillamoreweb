import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { actualizar, alternarActivo, crear, listar } from '#lib/server/catalogos.js'
import { puedeModificar, requerirPuedeModificar } from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import { validarTipoPresentacion } from '#lib/validacion/tipos-presentacion.js'

const POR_PAGINA = 20
const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const mostrarInactivos = url.searchParams.get('mostrarInactivos') === '1'
  const orden = url.searchParams.get('orden') === 'desc' ? 'desc' : 'asc'
  const paginaSolicitada = Number(url.searchParams.get('pagina'))
  const pagina =
    Number.isInteger(paginaSolicitada) && paginaSolicitada > 0 ? paginaSolicitada : 1

  const resultado = await listar('tipos-presentacion', {
    busqueda,
    mostrarInactivos,
    pagina,
    porPagina: POR_PAGINA,
    direccionOrden: orden,
  })

  return {
    ...resultado,
    busqueda,
    mostrarInactivos,
    orden,
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  crear: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarTipoPresentacion(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        nombre: datos.nombre,
        abreviatura: datos.abreviatura,
        descripcion: datos.descripcion ?? '',
        crearAbierto: true,
      })
    }

    try {
      await crear('tipos-presentacion', datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        nombre: datos.nombre,
        abreviatura: datos.abreviatura,
        descripcion: datos.descripcion ?? '',
        crearAbierto: true,
      })
    }

    return { exito: 'Tipo de presentación creado correctamente.' }
  },

  actualizar: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const { datos, errores } = validarTipoPresentacion(formData)

    if (id === '') {
      return fail(400, {
        error: 'Falta el identificador del tipo de presentación.',
        errores,
        id,
        nombre: datos.nombre,
        abreviatura: datos.abreviatura,
        descripcion: datos.descripcion ?? '',
        actualizarAbierto: true,
      })
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        id,
        nombre: datos.nombre,
        abreviatura: datos.abreviatura,
        descripcion: datos.descripcion ?? '',
        actualizarAbierto: true,
      })
    }

    try {
      await actualizar('tipos-presentacion', id, datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        id,
        nombre: datos.nombre,
        abreviatura: datos.abreviatura,
        descripcion: datos.descripcion ?? '',
        actualizarAbierto: true,
      })
    }

    return { exito: 'Tipo de presentación actualizado correctamente.' }
  },

  alternarActivo: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activo = formData.get('activo') === 'true'

    if (id === '') {
      return fail(400, {
        error: 'Falta el identificador del tipo de presentación.',
      })
    }

    try {
      const fila = await alternarActivo('tipos-presentacion', id, activo)
      return {
        exito: fila.activo
          ? 'Tipo de presentación activado correctamente.'
          : 'Tipo de presentación desactivado correctamente.',
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
