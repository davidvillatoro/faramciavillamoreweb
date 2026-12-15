export type ItemCarrito = {
  lineaId: string
  productoId: string
  presentacionId: string
  nombreProducto: string
  nombrePresentacion: string
  codigoBarras: string | null
  esServicio: boolean
  requiereReceta: boolean
  controlEspecial: boolean
  cantidad: number
  precioUnit: number
  descuento: number
  subtotal: number
}

export type TotalesCarrito = {
  subtotal: number
  descuento: number
  impuesto: number
  total: number
}

function redondearDinero(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

function normalizarEnteroPositivo(valor: number): number {
  if (!Number.isFinite(valor)) return 1
  return Math.max(1, Math.trunc(valor))
}

function normalizarDineroNoNegativo(valor: number): number {
  if (!Number.isFinite(valor)) return 0
  return Math.max(0, redondearDinero(valor))
}

export function calcularSubtotalItem(cantidad: number, precioUnit: number, descuento: number): number {
  const subtotal = cantidad * precioUnit - descuento
  return Math.max(0, redondearDinero(subtotal))
}

export function calcularTotales(items: ItemCarrito[], descuentoGlobal: number, impuesto = 0): TotalesCarrito {
  const subtotal = redondearDinero(items.reduce((suma, item) => suma + item.subtotal, 0))
  const descuento = Math.min(subtotal, normalizarDineroNoNegativo(descuentoGlobal))
  const impuestoNormalizado = normalizarDineroNoNegativo(impuesto)
  const total = Math.max(0, redondearDinero(subtotal - descuento + impuestoNormalizado))

  return { subtotal, descuento, impuesto: impuestoNormalizado, total }
}

export function crearCarrito() {
  let items = $state<ItemCarrito[]>([])
  let descuentoGlobal = $state(0)
  let impuesto = $state(0)

  const totales = $derived(calcularTotales(items, descuentoGlobal, impuesto))
  const cantidadLineas = $derived(items.length)
  const cantidadUnidades = $derived(items.reduce((suma, item) => suma + item.cantidad, 0))

  function agregarItem(datos: Omit<ItemCarrito, 'lineaId' | 'subtotal'> & { lineaId?: string }): void {
    const cantidad = normalizarEnteroPositivo(datos.cantidad)
    const precioUnit = normalizarDineroNoNegativo(datos.precioUnit)
    const descuento = normalizarDineroNoNegativo(datos.descuento)
    const existente = items.find((item) => item.presentacionId === datos.presentacionId)

    if (existente) {
      const nuevaCantidad = normalizarEnteroPositivo(existente.cantidad + cantidad)
      items = items.map((item) => {
        if (item.presentacionId !== datos.presentacionId) return item
        return {
          ...item,
          cantidad: nuevaCantidad,
          subtotal: calcularSubtotalItem(nuevaCantidad, item.precioUnit, item.descuento),
        }
      })
      return
    }

    const linea: ItemCarrito = {
      lineaId: datos.lineaId ?? crypto.randomUUID(),
      productoId: datos.productoId,
      presentacionId: datos.presentacionId,
      nombreProducto: datos.nombreProducto,
      nombrePresentacion: datos.nombrePresentacion,
      codigoBarras: datos.codigoBarras,
      esServicio: datos.esServicio,
      requiereReceta: datos.requiereReceta,
      controlEspecial: datos.controlEspecial,
      cantidad,
      precioUnit,
      descuento,
      subtotal: calcularSubtotalItem(cantidad, precioUnit, descuento),
    }

    items = [...items, linea]
  }

  function actualizarItem(lineaId: string, cambios: Partial<Pick<ItemCarrito, 'cantidad' | 'precioUnit' | 'descuento'>>): void {
    items = items.map((item) => {
      if (item.lineaId !== lineaId) return item

      const cantidad = cambios.cantidad === undefined ? item.cantidad : normalizarEnteroPositivo(cambios.cantidad)
      const precioUnit = cambios.precioUnit === undefined ? item.precioUnit : normalizarDineroNoNegativo(cambios.precioUnit)
      const descuento = cambios.descuento === undefined ? item.descuento : normalizarDineroNoNegativo(cambios.descuento)

      return {
        ...item,
        cantidad,
        precioUnit,
        descuento,
        subtotal: calcularSubtotalItem(cantidad, precioUnit, descuento),
      }
    })
  }

  function aumentar(lineaId: string): void {
    const item = items.find((linea) => linea.lineaId === lineaId)
    if (!item) return
    actualizarItem(lineaId, { cantidad: item.cantidad + 1 })
  }

  function disminuir(lineaId: string): void {
    const item = items.find((linea) => linea.lineaId === lineaId)
    if (!item) return
    if (item.cantidad <= 1) {
      remover(lineaId)
      return
    }
    actualizarItem(lineaId, { cantidad: item.cantidad - 1 })
  }

  function remover(lineaId: string): void {
    items = items.filter((item) => item.lineaId !== lineaId)
  }

  function vaciar(): void {
    items = []
    descuentoGlobal = 0
    impuesto = 0
  }

  function establecerDescuentoGlobal(valor: number): void {
    descuentoGlobal = normalizarDineroNoNegativo(valor)
  }

  function establecerImpuesto(valor: number): void {
    impuesto = normalizarDineroNoNegativo(valor)
  }

  return {
    get items() {
      return items
    },
    get descuentoGlobal() {
      return descuentoGlobal
    },
    get impuesto() {
      return impuesto
    },
    get totales() {
      return totales
    },
    get cantidadLineas() {
      return cantidadLineas
    },
    get cantidadUnidades() {
      return cantidadUnidades
    },
    agregarItem,
    actualizarItem,
    aumentar,
    disminuir,
    remover,
    vaciar,
    establecerDescuentoGlobal,
    establecerImpuesto,
  }
}

export type CarritoPOS = ReturnType<typeof crearCarrito>
