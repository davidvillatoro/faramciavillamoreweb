import { fail } from '@sveltejs/kit'
import {
  calcularStockPorPresentacion,
  crearEntradaInventario,
} from '#lib/server/inventario.js'
import {
  alternarActivoLote,
  listarLotes,
  type EstadoLote,
} from '#lib/server/lotes.js'
import { listarProductos } from '#lib/server/productos.js'
import {
  puedeModificar,
  requerirPuedeModificar,
} from '#lib/server/permisos.js'
import { leerTexto } from '#lib/validacion/campos.js'
import {
  ESTADOS_LOTE_FORMULARIO,
  validarEntradaInventario,
} from '#lib/validacion/inventario.js'
import type { Actions, PageServerLoad } from './$types'

const POR_PAGINA = 20
const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function estadoValido(valor: string | null): EstadoLote | null {
  if (valor === null || valor === '') return null
  return ESTADOS_LOTE_FORMULARIO.includes(valor as EstadoLote)
    ? (valor as EstadoLote)
    : null
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const productoId = url.searchParams.get('productoId') ?? null
  const estado = estadoValido(url.searchParams.get('estado'))
  const activoTexto = url.searchParams.get('activo')
  const activo = activoTexto === null || activoTexto === '' ? null : activoTexto === '1'
  const vencenEnDiasTexto = url.searchParams.get('vencenEnDias')
  const vencenEnDiasParsed = Number(vencenEnDiasTexto)
  const vencenEnDias =
    vencenEnDiasTexto && Number.isInteger(vencenEnDiasParsed) && vencenEnDiasParsed >= 0
      ? vencenEnDiasParsed
      : null
  const paginaSolicitada = Number(url.searchParams.get('pagina'))
  const pagina =
    Number.isInteger(paginaSolicitada) && paginaSolicitada > 0 ? paginaSolicitada : 1

  const [resultado, productos, presentaciones] = await Promise.all([
    listarLotes({
      busqueda,
      productoId,
      estado,
      activo,
      vencenEnDias,
      pagina,
      porPagina: POR_PAGINA,
    }),
    listarProductos({ porPagina: 100 }),
    calcularStockPorPresentacion({}),
  ])

  return {
    ...resultado,
    productos: productos.filas.map((producto) => ({
      id: producto.id,
      nombre: producto.nombre,
    })),
    presentaciones: presentaciones.map((presentacion) => ({
      id: presentacion.presentacionId,
      productoId: presentacion.productoId,
      etiqueta: `${presentacion.nombreProducto} · ${presentacion.nombreTipoPresentacion}`,
    })),
    busqueda,
    productoId,
    estado,
    activo,
    vencenEnDias,
    puedeModificar: puedeModificar(locals.usuario),
  }
}

export const actions = {
  crearEntrada: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarEntradaInventario(formData)

    if (
      Object.keys(errores.lote).length > 0 ||
      errores.presentaciones.length > 0
    ) {
      return fail(400, { errores, entradaAbierto: true })
    }

    if (!datos.lote.fechaRecepcion || !datos.lote.fechaVencimiento) {
      return fail(400, { error: 'Las fechas del lote son obligatorias.', entradaAbierto: true })
    }

    try {
      await crearEntradaInventario({
        lote: {
          numero: datos.lote.numero,
          productoId: datos.lote.productoId,
          fechaRecepcion: datos.lote.fechaRecepcion,
          fechaVencimiento: datos.lote.fechaVencimiento,
          cantidad: datos.lote.cantidad,
          cantidadDisponible: datos.lote.cantidadDisponible,
          precioCostoUnitario: datos.lote.precioCostoUnitario,
          estado: datos.lote.estado,
          activo: true,
        },
        presentaciones: datos.presentaciones,
      })
    } catch (error) {
      return fail(400, {
        error: mensajeDeError(error),
        entradaAbierto: true,
      })
    }

    return { exito: 'Entrada de inventario registrada correctamente.' }
  },

  alternarActivo: async ({ request, locals }) => {
    requerirPuedeModificar(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activo = formData.get('activo') === 'true'

    if (id === '') {
      return fail(400, { error: 'Falta el identificador del lote.' })
    }

    try {
      const lote = await alternarActivoLote(id, activo)

      return {
        exito: lote.activo
          ? 'Lote activado correctamente.'
          : 'Lote desactivado correctamente.',
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }
  },
} satisfies Actions
