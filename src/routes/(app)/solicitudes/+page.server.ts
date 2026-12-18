import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import {
  cambiarEstadoSolicitud,
  editarNombreSolicitud,
  eliminarSolicitud,
  listarSolicitudes,
  registrarSolicitud,
} from '#lib/server/solicitudes.js'
import {
  puedeModificarSolicitudes,
  requerirPuedeModificarSolicitudes,
  requerirPuedeVerSolicitudes,
} from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import { validarSolicitud } from '#lib/validacion/solicitud.js'

const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function leerEstado(valor: string | null): 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO' | null {
  if (valor === 'PENDIENTE' || valor === 'ATENDIDO' || valor === 'DESCARTADO') return valor
  return null
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const usuario = requerirPuedeVerSolicitudes(locals.usuario)

  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const estado = leerEstado(url.searchParams.get('estado'))

  const solicitudes = await listarSolicitudes({ busqueda, estado })

  return {
    solicitudes,
    busqueda,
    estado: estado ?? '',
    puedeModificarSolicitudes: puedeModificarSolicitudes(usuario),
  }
}

export const actions = {
  registrar: async ({ request, locals }) => {
    requerirPuedeVerSolicitudes(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarSolicitud(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        nombre: datos.nombre,
        registrarAbierto: true,
      })
    }

    try {
      const fila = await registrarSolicitud(datos.nombre)
      return {
        exito:
          fila.cantidadClientes === 1
            ? 'Solicitud registrada correctamente.'
            : `Solicitud registrada. Ahora la pidieron ${fila.cantidadClientes} clientes.`,
      }
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        nombre: datos.nombre,
        registrarAbierto: true,
      })
    }
  },

  cambiarEstado: async ({ request, locals }) => {
    requerirPuedeModificarSolicitudes(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const estado = leerTexto(formData, 'estado')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador de la solicitud.' })
    }

    if (estado !== 'PENDIENTE' && estado !== 'ATENDIDO' && estado !== 'DESCARTADO') {
      return fail(400, { error: 'El estado seleccionado no es válido.' })
    }

    try {
      await cambiarEstadoSolicitud(id, estado)
      return { exito: 'Estado actualizado correctamente.' }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },

  editarNombre: async ({ request, locals }) => {
    requerirPuedeModificarSolicitudes(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const { datos, errores } = validarSolicitud(formData)

    if (id === '') {
      return fail(400, {
        error: 'Falta el identificador de la solicitud.',
        erroresEditar: errores,
        editarAbierto: true,
      })
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        id,
        erroresEditar: errores,
        nombreEditar: datos.nombre,
        editarAbierto: true,
      })
    }

    try {
      await editarNombreSolicitud(id, datos.nombre)
      return { exito: 'Solicitud actualizada correctamente.' }
    } catch (error) {
      return fail(400, {
        id,
        error: mensajeDeError(error),
        nombreEditar: datos.nombre,
        editarAbierto: true,
      })
    }
  },

  eliminar: async ({ request, locals }) => {
    requerirPuedeModificarSolicitudes(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador de la solicitud.' })
    }

    try {
      await eliminarSolicitud(id)
      return { exito: 'Solicitud eliminada correctamente.' }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
