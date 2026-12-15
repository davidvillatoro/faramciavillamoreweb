import { fail } from '@sveltejs/kit'
import { listarClientesActivos } from '#lib/server/clientes.js'
import { buscarProductosPOS } from '#lib/server/pos.js'
import {
  puedeAplicarDescuentoVenta,
  puedeCrearVenta,
  puedeEditarPrecioVenta,
  requerirPuedeCrearVenta,
} from '#lib/server/permisos.js'
import { crearVenta } from '#lib/server/ventas.js'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  requerirPuedeCrearVenta(locals.usuario)

  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const [productos, clientes] = await Promise.all([
    busqueda ? buscarProductosPOS(busqueda, { limite: 30 }) : buscarProductosPOS('', { limite: 20 }),
    listarClientesActivos(),
  ])

  return {
    busqueda,
    productos,
    clientes,
    puedeCrearVenta: puedeCrearVenta(locals.usuario),
    puedeEditarPrecio: puedeEditarPrecioVenta(locals.usuario),
    puedeAplicarDescuento: puedeAplicarDescuentoVenta(locals.usuario),
  }
}

export const actions = {
  crear: async ({ request, locals }) => {
    const usuario = requerirPuedeCrearVenta(locals.usuario)

    const formData = await request.formData()
    const payloadTexto = formData.get('payload')

    if (typeof payloadTexto !== 'string' || payloadTexto.trim() === '') {
      return fail(400, { error: 'Venta no fue creada: no se recibió la información de la venta.' })
    }

    let payload: unknown
    try {
      payload = JSON.parse(payloadTexto)
    } catch {
      return fail(400, { error: 'Venta no fue creada: la información de la venta no es válida.' })
    }

    try {
      const venta = await crearVenta(payload, {
        usuarioId: usuario.id,
        puedeEditarPrecio: puedeEditarPrecioVenta(locals.usuario),
        puedeAplicarDescuento: puedeAplicarDescuentoVenta(locals.usuario),
      })

      return {
        exito: `Venta creada correctamente. Venta #${venta.numero} registrada.`,
        ventaId: venta.id,
        numeroVenta: venta.numero,
        cambio: venta.cambio,
      }
    } catch (error) {
      const motivo = error instanceof Error ? error.message : 'ocurrió un error inesperado.'
      return fail(400, { error: `Venta no fue creada: ${motivo}` })
    }  },
} satisfies Actions
