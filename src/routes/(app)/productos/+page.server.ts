import { fail } from '@sveltejs/kit'
import { listar } from '#lib/server/catalogos.js'
import {
  actualizarProducto,
  alternarActivo,
  buscarProductos,
  crearProducto,
  listarProductos,
} from '#lib/server/productos.js'
import {
  puedeModificar,
  requerirPuedeModificar,
} from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import {
  validarProducto,
  type DatosProducto,
} from '#lib/validacion/producto.js'
import type { Actions, PageServerLoad } from './$types'

const POR_PAGINA = 20
const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function valoresDelFormulario(datos: DatosProducto) {
  return {
    nombre: datos.nombre,
    descripcion: datos.descripcion,
    codigo: datos.codigo,
    categoriaId: datos.categoriaId,
    laboratorioId: datos.laboratorioId,
    requiereReceta: datos.requiereReceta,
    controlEspecial: datos.controlEspecial,
    esServicio: datos.esServicio,
  }
}

function leerBooleanParam(url: URL, param: string): boolean | undefined {
  const valor = url.searchParams.get(param)
  if (valor === null) return undefined
  return valor === '1'
}

export const load: PageServerLoad = async ({ locals, url }) => {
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
    busqueda,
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

  const [categorias, laboratorios] = await Promise.all([
    listar('categorias'),
    listar('laboratorios'),
  ])

  return {
    ...resultado,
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
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  crear: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarProducto(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        ...valoresDelFormulario(datos),
        crearAbierto: true,
      })
    }

    try {
      await crearProducto(datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        ...valoresDelFormulario(datos),
        crearAbierto: true,
      })
    }

    return { exito: 'Producto creado correctamente.' }
  },

  actualizar: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del producto.' })
    }

    const { datos, errores } = validarProducto(formData)

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        errores,
        id,
        ...valoresDelFormulario(datos),
        actualizarAbierto: true,
      })
    }

    try {
      await actualizarProducto(id, datos)
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        id,
        ...valoresDelFormulario(datos),
        actualizarAbierto: true,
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
