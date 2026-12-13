import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { actualizar, alternarActivo, crear, listar } from '#lib/server/catalogos.js'
import { puedeModificar, requerirPuedeModificar } from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import { validarLaboratorio } from '#lib/validacion/laboratorios.js'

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

  const resultado = await listar('laboratorios', {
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
    const { datos, errores } = validarLaboratorio(formData)
    const valores = {
      nombre: datos.nombre,
      pais: datos.pais ?? '',
      contacto: datos.contacto ?? '',
      telefono: datos.telefono ?? '',
      email: datos.email ?? '',
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, { errores, ...valores, crearAbierto: true })
    }

    try {
      await crear('laboratorios', datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        ...valores,
        crearAbierto: true,
      })
    }

    return { exito: 'Laboratorio creado correctamente.' }
  },

  actualizar: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const { datos, errores } = validarLaboratorio(formData)
    const valores = {
      nombre: datos.nombre,
      pais: datos.pais ?? '',
      contacto: datos.contacto ?? '',
      telefono: datos.telefono ?? '',
      email: datos.email ?? '',
    }

    if (id === '') {
      return fail(400, {
        error: 'Falta el identificador del laboratorio.',
        errores,
        id,
        ...valores,
        actualizarAbierto: true,
      })
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, { errores, id, ...valores, actualizarAbierto: true })
    }

    try {
      await actualizar('laboratorios', id, datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        id,
        ...valores,
        actualizarAbierto: true,
      })
    }

    return { exito: 'Laboratorio actualizado correctamente.' }
  },

  alternarActivo: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activo = formData.get('activo') === 'true'

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del laboratorio.' })
    }

    try {
      const fila = await alternarActivo('laboratorios', id, activo)
      return {
        exito: fila.activo
          ? 'Laboratorio activado correctamente.'
          : 'Laboratorio desactivado correctamente.',
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
