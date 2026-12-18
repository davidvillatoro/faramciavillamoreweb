import { fail } from '@sveltejs/kit'
import { listar } from '#lib/server/catalogos.js'
import { listarInventario } from '#lib/server/inventario.js'
import { obtenerPresentaciones } from '#lib/server/presentaciones.js'
import {
  actualizarProductoCompleto,
  alternarActivo,
  buscarProductos,
  crearProductoCompleto,
  listarComponentesSeleccionados,
  listarProductos,
  obtenerProducto,
} from '#lib/server/productos.js'
import { listarSolicitudes, registrarSolicitud } from '#lib/server/solicitudes.js'
import {
  puedeModificar,
  requerirPuedeModificar,
  requerirSesion,
} from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import { validarSolicitud } from '#lib/validacion/solicitud.js'
import {
  aDatosProductoCompleto,
  hayErroresProductoCompleto,
  validarProductoCompleto,
} from '#lib/validacion/producto-completo.js'
import type { Actions, PageServerLoad } from './$types'

const POR_PAGINA = 20
const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function leerBooleanParam(url: URL, param: string): boolean | undefined {
  const valor = url.searchParams.get(param)
  if (valor === null) return undefined
  return valor === '1'
}

function leerEstadoSolicitud(valor: string | null): 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO' | null {
  if (valor === 'PENDIENTE' || valor === 'ATENDIDO' || valor === 'DESCARTADO') return valor
  return null
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const pestana = url.searchParams.get('tab') === 'solicitados' ? 'solicitados' : 'productos'
  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const mostrarInactivos = url.searchParams.get('mostrarInactivos') === '1'
  const filtroRequiereReceta = leerBooleanParam(url, 'filtroRequiereReceta')
  const filtroControlEspecial = leerBooleanParam(url, 'filtroControlEspecial')
  const filtroEsServicio = leerBooleanParam(url, 'filtroEsServicio')
  const categoriaId = url.searchParams.get('categoriaId') ?? null
  const laboratorioId = url.searchParams.get('laboratorioId') ?? null
  const orden = url.searchParams.get('orden') === 'desc' ? 'desc' : 'asc'
  const paginaSolicitada = Number(url.searchParams.get('pagina'))
  const pagina =
    Number.isInteger(paginaSolicitada) && paginaSolicitada > 0 ? paginaSolicitada : 1

  const resultado = await listarProductos({
    busqueda: pestana === 'productos' ? busqueda : '',
    mostrarInactivos,
    filtroRequiereReceta,
    filtroControlEspecial,
    filtroEsServicio,
    categoriaId,
    laboratorioId,
    pagina,
    porPagina: POR_PAGINA,
    orden,
  })

  const busquedaPos = url.searchParams.get('qpos')?.trim() ?? ''
  const resultadosBusqueda = await buscarProductos(busquedaPos)

  const busquedaSolicitud = url.searchParams.get('qs')?.trim() ?? ''
  const estadoSolicitud = leerEstadoSolicitud(url.searchParams.get('estadoSolicitud'))

  const [categorias, laboratorios, tiposPresentacion, unidadesMedida, componentes, solicitudes] =
    await Promise.all([
      listar('categorias'),
      listar('laboratorios'),
      listar('tipos-presentacion'),
      listar('unidades-medida'),
      listar('componentes'),
      listarSolicitudes({ busqueda: busquedaSolicitud, estado: estadoSolicitud }),
    ])

  return {
    ...resultado,
    pestana,
    busqueda,
    busquedaPos,
    resultadosBusqueda,
    mostrarInactivos,
    orden,
    filtroRequiereReceta,
    filtroControlEspecial,
    filtroEsServicio,
    categoriaId,
    laboratorioId,
    categorias: categorias.filas,
    laboratorios: laboratorios.filas,
    tiposPresentacion: tiposPresentacion.filas,
    unidadesMedida: unidadesMedida.filas,
    componentes: componentes.filas,
    puedeModificar: puedeModificar(locals.usuario),
    solicitudes,
    busquedaSolicitud,
    estadoSolicitud: estadoSolicitud ?? '',
  }
}

export const actions = {
  registrarSolicitud: async ({ request, locals }) => {
    requerirSesion(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarSolicitud(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        erroresSolicitud: errores,
        nombreSolicitud: datos.nombre,
        registrarSolicitudAbierto: true,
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
        nombreSolicitud: datos.nombre,
        registrarSolicitudAbierto: true,
      })
    }
  },

  prepararEdicion: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del producto.' })
    }

    try {
      const [producto, presentaciones, inventario, componentes] = await Promise.all([
        obtenerProducto(id),
        obtenerPresentaciones(id),
        listarInventario({ productoId: id, activo: true, porPagina: 100 }),
        listarComponentesSeleccionados(id),
      ])

      return {
        editarAbierto: true,
        productoEnEdicion: producto,
        presentacionesEnEdicion: presentaciones,
        inventariosEnEdicion: inventario.filas,
        componentesEnEdicion: componentes.map((componente) => componente.id),
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },

  crearCompleto: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarProductoCompleto(formData)

    if (hayErroresProductoCompleto(errores)) {
      return fail(400, { erroresCompleto: errores, crearCompletoAbierto: true })
    }

    try {
      await crearProductoCompleto(aDatosProductoCompleto(datos))
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        crearCompletoAbierto: true,
      })
    }

    return { exito: 'Producto creado correctamente con sus presentaciones y lotes.' }
  },

  actualizarCompleto: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del producto.' })
    }

    const { datos, errores } = validarProductoCompleto(formData)

    if (hayErroresProductoCompleto(errores)) {
      return fail(400, { erroresCompleto: errores, actualizarCompletoAbierto: true })
    }

    try {
      await actualizarProductoCompleto(id, aDatosProductoCompleto(datos))
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        actualizarCompletoAbierto: true,
      })
    }

    return { exito: 'Producto actualizado correctamente.' }
  },

  alternarActivo: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activo = formData.get('activo') === 'true'

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del producto.' })
    }

    try {
      const fila = await alternarActivo(id, activo)

      return {
        exito: fila.activo
          ? 'Producto activado correctamente.'
          : 'Producto desactivado correctamente.',
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
