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
  const soloAgotados = url.searchParams.get('soloAgotados') === '1'

  const [stock, productos, ajustes] = await Promise.all([
    calcularStockPorPresentacion({ busqueda, productoId }),
    listarProductos({ porPagina: 100 }),
    listarAjustesInventario(),
  ])

  const conEstado = stock.map((fila) => ({
    ...fila,
    id: fila.presentacionId,
    agotado: fila.disponible <= 0,
    bajoStock: fila.disponible > 0 && fila.disponible <= fila.stockMinimo,
  }))

  // Los resúmenes se calculan antes del filtro de la tabla para que no cambien al filtrar.
  const totalUnidades = conEstado.reduce((suma, fila) => suma + fila.disponible, 0)
  const presentacionesBajoStock = conEstado.filter((fila) => fila.bajoStock).length
  const presentacionesAgotadas = conEstado.filter((fila) => fila.agotado).length

  const filas = conEstado.filter((fila) => {
    if (soloAgotados) return fila.agotado
    if (soloBajoStock) return fila.agotado || fila.bajoStock
    return true
  })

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
    soloAgotados,
    totalUnidades,
    totalPresentaciones: conEstado.length,
    presentacionesBajoStock,
    presentacionesAgotadas,
    puedeModificar: puedeModificar(locals.usuario),
  }
}
