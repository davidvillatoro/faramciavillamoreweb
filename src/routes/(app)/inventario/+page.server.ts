import {
  calcularStockPorPresentacion,
  listarAjustesInventario,
} from '#lib/server/inventario.js'
import { listarProductos } from '#lib/server/productos.js'
import { puedeModificar } from '#lib/server/permisos.js'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const productoId = url.searchParams.get('productoId') ?? null
  const soloBajoStock = url.searchParams.get('soloBajoStock') === '1'

  const [stock, productos, ajustes] = await Promise.all([
    calcularStockPorPresentacion({ busqueda, productoId }),
    listarProductos({ porPagina: 100 }),
    listarAjustesInventario(),
  ])

  const filas = stock
    .map((fila) => ({
      ...fila,
      id: fila.presentacionId,
      bajoStock: fila.disponible < fila.stockMinimo,
    }))
    .filter((fila) => !soloBajoStock || fila.bajoStock)

  const totalUnidades = filas.reduce((suma, fila) => suma + fila.disponible, 0)
  const presentacionesBajoStock = filas.filter((fila) => fila.bajoStock).length

  return {
    filas,
    productos: productos.filas.map((producto) => ({
      id: producto.id,
      nombre: producto.nombre,
    })),
    ajustes,
    busqueda,
    productoId,
    soloBajoStock,
    totalUnidades,
    presentacionesBajoStock,
    puedeModificar: puedeModificar(locals.usuario),
  }
}
