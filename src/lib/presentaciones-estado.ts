import type { PresentacionEstadoFormulario } from '#lib/validacion/producto-completo.js'

export type PresentacionBaseEstado = {
  id: string
  activo: boolean
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: number
  precioCosto: number | null
  margenPorcentaje: number | null
  codigoBarras: string | null
  stockMinimo: number
}

export type InventarioBaseEstado = {
  id: string
  loteId: string
  presentacionId: string
  numeroLote: string
  fechaVencimiento: Date | string
  cantidad: number
  ubicacion: string | null
}

export function mapearPresentacionesEstado(
  presentaciones: PresentacionBaseEstado[],
  inventarios: InventarioBaseEstado[],
): PresentacionEstadoFormulario[] {
  return presentaciones.map((presentacion) => {
    const inventariosPresentacion = inventarios.filter(
      (inventario) => inventario.presentacionId === presentacion.id,
    )

    return {
      clave: presentacion.id,
      id: presentacion.id,
      activo: presentacion.activo,
      tipoPresentacionId: presentacion.tipoPresentacionId,
      unidadMedidaId: presentacion.unidadMedidaId,
      precioVenta: String(presentacion.precioVenta),
      precioCosto:
        presentacion.precioCosto !== null ? String(presentacion.precioCosto) : '',
      margenPorcentaje:
        presentacion.margenPorcentaje !== null
          ? String(presentacion.margenPorcentaje)
          : '',
      codigoBarras: presentacion.codigoBarras ?? '',
      stockMinimo: String(presentacion.stockMinimo),
      stockActual: inventariosPresentacion.reduce(
        (suma, inventario) => suma + inventario.cantidad,
        0,
      ),
      lotesExistentes: inventariosPresentacion.map((inventario) => ({
        loteId: inventario.loteId,
        inventarioId: inventario.id,
        numero: inventario.numeroLote,
        fechaVencimiento: new Date(inventario.fechaVencimiento),
        cantidad: inventario.cantidad,
        ubicacion: inventario.ubicacion,
      })),
      lotesNuevos: [],
    }
  })
}
