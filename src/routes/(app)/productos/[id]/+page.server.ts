import { fail } from '@sveltejs/kit'
import { listar } from '#lib/server/catalogos.js'
import {
  guardarComponentes,
  listarComponentesSeleccionados,
  obtenerProducto,
} from '#lib/server/productos.js'
import {
  actualizarPresentacion,
  alternarPresentacion,
  crearPresentacion,
  obtenerPresentaciones,
} from '#lib/server/presentaciones.js'
import { puedeModificar, requerirPuedeModificar } from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import { validarPresentacion, type DatosPresentacion } from '#lib/validacion/presentaciones.js'
import type { Actions, PageServerLoad } from './$types'

const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function valoresDelFormulario(datos: DatosPresentacion) {
  return {
    productoId: datos.productoId,
    tipoPresentacionId: datos.tipoPresentacionId,
    unidadMedidaId: datos.unidadMedidaId,
    precioVenta: datos.precioVenta,
    precioCosto: datos.precioCosto ?? '',
    margenPorcentaje: datos.margenPorcentaje ?? '',
    codigoBarras: datos.codigoBarras ?? '',
    stockMinimo: datos.stockMinimo,
    activo: datos.activo,
  }
}

export const load: PageServerLoad = async ({ params, locals }) => {
  const id = params.id
  const productoDetalle = await obtenerProducto(id)
  const [categorias, laboratorios, tiposPresentacion, unidadesMedida, componentes] =
    await Promise.all([
      listar('categorias'),
      listar('laboratorios'),
      listar('tipos-presentacion'),
      listar('unidades-medida'),
      listar('componentes'),
    ])

  return {
    producto: productoDetalle,
    presentaciones: await obtenerPresentaciones(id),
    categorias: categorias.filas,
    laboratorios: laboratorios.filas,
    tipos: tiposPresentacion.filas,
    unidades: unidadesMedida.filas,
    componentes: componentes.filas,
    componentesSeleccionados: await listarComponentesSeleccionados(id),
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  crearPresentacion: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarPresentacion(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        ...valoresDelFormulario(datos),
        crearPresentacionAbierto: true,
      })
    }

    try {
      await crearPresentacion(datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        ...valoresDelFormulario(datos),
        crearPresentacionAbierto: true,
      })
    }

    return { exito: 'Presentación creada correctamente.' }
  },

  actualizarPresentacion: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador de la presentación.' })
    }

    const { datos, errores } = validarPresentacion(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        id,
        ...valoresDelFormulario(datos),
        actualizarPresentacionAbierto: true,
      })
    }

    try {
      await actualizarPresentacion(id, datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        id,
        ...valoresDelFormulario(datos),
        actualizarPresentacionAbierto: true,
      })
    }

    return { exito: 'Presentación actualizada correctamente.' }
  },

  alternarPresentacion: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activo = formData.get('activo') === 'true'

    if (id === '') {
      return fail(400, { error: 'Falta el identificador de la presentación.' })
    }

    try {
      const fila = await alternarPresentacion(id, activo)

      return {
        exito: fila.activo
          ? 'Presentación activada correctamente.'
          : 'Presentación desactivada correctamente.',
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },

  guardarComponentes: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const ids = formData
      .getAll('componenteIds')
      .filter((valor): valor is string => typeof valor === 'string')

    try {
      await guardarComponentes(formData.get('productoId') as string, ids)
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }

    return { exito: 'Componentes guardados correctamente.' }
  },
} satisfies Actions
