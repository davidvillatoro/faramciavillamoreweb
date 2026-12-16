import { normalizarTextoOpcional } from '#lib/texto.js';

export type MetodoPagoVenta = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO'
export type MetodoPagoMixto = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'

export type PagoMixtoInput = {
  metodoPago: MetodoPagoMixto
  monto: number
}

export type ItemVentaInput = {
  presentacionId: string
  cantidad: number
  precioUnit?: number
  descuento?: number
}

export type CrearVentaInput = {
  clienteId?: string
  nitReceptor?: string
  nombreReceptor?: string
  direccionReceptor?: string
  descuento: number
  metodoPago: MetodoPagoVenta
  efectivoRecibido?: number
  pagos?: PagoMixtoInput[]
  items: ItemVentaInput[]
}

export type ItemVentaNormalizado = {
  presentacionId: string
  cantidad: number
  precioUnit: number
  descuento: number
  subtotal: number
}

export type VentaNormalizada = {
  clienteId: string | null
  nitReceptor: string | null
  nombreReceptor: string | null
  direccionReceptor: string | null
  descuento: number
  impuesto: number
  subtotal: number
  total: number
  metodoPago: MetodoPagoVenta
  efectivoRecibido: number | null
  cambio: number | null
  pagos: Array<{ metodoPago: MetodoPagoMixto; monto: number }>
  items: ItemVentaNormalizado[]
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function leerTextoOpcional(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const texto = valor.trim()
  return texto === '' ? null : texto
}

function leerNumero(valor: unknown, etiqueta: string): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw new Error(`${etiqueta} no es válido.`)
  }
  return valor
}

function leerDineroNoNegativo(valor: unknown, etiqueta: string): number {
  const numero = leerNumero(valor, etiqueta)
  if (numero < 0) {
    throw new Error(`${etiqueta} no puede ser negativo.`)
  }
  return Math.round((numero + Number.EPSILON) * 100) / 100
}

function leerEnteroPositivo(valor: unknown, etiqueta: string): number {
  const numero = leerNumero(valor, etiqueta)
  if (!Number.isInteger(numero) || numero <= 0) {
    throw new Error(`${etiqueta} debe ser un entero mayor que 0.`)
  }
  return numero
}

function leerMetodoPago(valor: unknown): MetodoPagoVenta {
  if (valor === 'EFECTIVO' || valor === 'TARJETA' || valor === 'TRANSFERENCIA' || valor === 'MIXTO') {
    return valor
  }
  throw new Error('El método de pago no es válido.')
}

function leerMetodoPagoMixto(valor: unknown): MetodoPagoMixto {
  if (valor === 'EFECTIVO' || valor === 'TARJETA' || valor === 'TRANSFERENCIA') {
    return valor
  }
  throw new Error('El método de pago mixto no es válido.')
}

export function validarCrearVentaInput(
  entrada: unknown,
  opciones: { puedeEditarPrecio: boolean; puedeAplicarDescuento: boolean },
): CrearVentaInput {
  if (!esObjeto(entrada)) {
    throw new Error('La solicitud de venta no es válida.')
  }

  const metodoPago = leerMetodoPago(entrada.metodoPago)
  const descuento = leerDineroNoNegativo(entrada.descuento ?? 0, 'El descuento')

  if (descuento > 0 && !opciones.puedeAplicarDescuento) {
    throw new Error('No tienes permiso para aplicar descuentos.')
  }

  if (!Array.isArray(entrada.items) || entrada.items.length === 0) {
    throw new Error('Debes agregar al menos un producto al carrito.')
  }

  const items: ItemVentaInput[] = entrada.items.map((item, indice) => {
    if (!esObjeto(item)) {
      throw new Error(`El ítem ${indice + 1} no es válido.`)
    }

    const presentacionId = leerTextoOpcional(item.presentacionId)
    if (!presentacionId) {
      throw new Error(`La presentación del ítem ${indice + 1} es obligatoria.`)
    }

    const cantidad = leerEnteroPositivo(item.cantidad, `La cantidad del ítem ${indice + 1}`)
    const descuentoItem = leerDineroNoNegativo(item.descuento ?? 0, `El descuento del ítem ${indice + 1}`)

    if (descuentoItem > 0 && !opciones.puedeAplicarDescuento) {
      throw new Error('No tienes permiso para aplicar descuentos.')
    }

    let precioUnit: number | undefined
    if (item.precioUnit !== undefined) {
      if (opciones.puedeEditarPrecio) {
        precioUnit = leerDineroNoNegativo(item.precioUnit, `El precio del ítem ${indice + 1}`)
      }
      // Si no tiene permiso para editar precio, se ignora el valor enviado y se usa el precio de catálogo.
    }

    return {
      presentacionId,
      cantidad,
      precioUnit,
      descuento: descuentoItem,
    }
  })

  let efectivoRecibido: number | undefined
  if (entrada.efectivoRecibido !== undefined && entrada.efectivoRecibido !== null) {
    efectivoRecibido = leerDineroNoNegativo(entrada.efectivoRecibido, 'El efectivo recibido')
  }

  let pagos: PagoMixtoInput[] | undefined
  if (entrada.pagos !== undefined) {
    if (!Array.isArray(entrada.pagos)) {
      throw new Error('Los pagos mixtos no son válidos.')
    }
    pagos = entrada.pagos.map((pago, indice) => {
      if (!esObjeto(pago)) {
        throw new Error(`El pago ${indice + 1} no es válido.`)
      }
      return {
        metodoPago: leerMetodoPagoMixto(pago.metodoPago),
        monto: leerDineroNoNegativo(pago.monto, `El monto del pago ${indice + 1}`),
      }
    })
  }

  return {
    clienteId: leerTextoOpcional(entrada.clienteId) ?? undefined,
    nitReceptor: leerTextoOpcional(entrada.nitReceptor) ?? undefined,
    nombreReceptor: normalizarTextoOpcional(typeof entrada.nombreReceptor === 'string' ? entrada.nombreReceptor : null) ?? undefined,
    direccionReceptor: normalizarTextoOpcional(typeof entrada.direccionReceptor === 'string' ? entrada.direccionReceptor : null) ?? undefined,
    descuento,
    metodoPago,
    efectivoRecibido,
    pagos,
    items,
  }
}

export function normalizarVenta(
  entrada: CrearVentaInput,
  preciosPorPresentacion: Map<string, number>,
): VentaNormalizada {
  const items: ItemVentaNormalizado[] = entrada.items.map((item, indice) => {
    const precioBase = preciosPorPresentacion.get(item.presentacionId)
    if (precioBase === undefined) {
      throw new Error(`La presentación del ítem ${indice + 1} no existe.`)
    }

    const precioUnit = item.precioUnit ?? Math.round((precioBase + Number.EPSILON) * 100) / 100
    if (precioUnit < 0) {
      throw new Error(`El precio del ítem ${indice + 1} no puede ser negativo.`)
    }

    const subtotalBruto = item.cantidad * precioUnit
    const descuento = item.descuento ?? 0
    if (descuento > subtotalBruto) {
      throw new Error(`El descuento del ítem ${indice + 1} no puede superar su subtotal.`)
    }

    const subtotal = Math.max(0, Math.round((subtotalBruto - descuento + Number.EPSILON) * 100) / 100)
    return {
      presentacionId: item.presentacionId,
      cantidad: item.cantidad,
      precioUnit,
      descuento,
      subtotal,
    }
  })

  const subtotal = Math.round((items.reduce((suma, item) => suma + item.subtotal, 0) + Number.EPSILON) * 100) / 100
  const descuento = entrada.descuento
  if (descuento > subtotal) {
    throw new Error('El descuento no puede superar el subtotal.')
  }

  const impuesto = 0
  const total = Math.max(0, Math.round((subtotal - descuento + impuesto + Number.EPSILON) * 100) / 100)

  let efectivoRecibido: number | null = null
  let cambio: number | null = null
  let pagos: Array<{ metodoPago: MetodoPagoMixto; monto: number }> = []

  if (entrada.metodoPago === 'EFECTIVO') {
    if (entrada.efectivoRecibido === undefined) {
      throw new Error('Debes indicar el efectivo recibido.')
    }
    if (entrada.efectivoRecibido < total) {
      throw new Error('El efectivo recibido no puede ser menor que el total.')
    }
    efectivoRecibido = entrada.efectivoRecibido
    cambio = Math.round((efectivoRecibido - total + Number.EPSILON) * 100) / 100
    pagos = [{ metodoPago: 'EFECTIVO', monto: total }]
  } else if (entrada.metodoPago === 'TARJETA' || entrada.metodoPago === 'TRANSFERENCIA') {
    efectivoRecibido = null
    cambio = null
    pagos = [{ metodoPago: entrada.metodoPago, monto: total }]
  } else {
    const pagosEntrada = entrada.pagos ?? []
    if (pagosEntrada.length === 0) {
      throw new Error('Debes indicar los pagos del método mixto.')
    }

    pagos = pagosEntrada.map((pago) => {
      if (pago.monto <= 0) {
        throw new Error('Los montos del pago mixto deben ser mayores que 0.')
      }
      return { metodoPago: pago.metodoPago, monto: pago.monto }
    })

    const sumaPagos = Math.round((pagos.reduce((suma, pago) => suma + pago.monto, 0) + Number.EPSILON) * 100) / 100
    if (Math.abs(sumaPagos - total) > 0.001) {
      throw new Error('La suma de los pagos mixtos debe ser igual al total.')
    }

    const pagoEfectivo = Math.round(
      (pagos.filter((pago) => pago.metodoPago === 'EFECTIVO').reduce((suma, pago) => suma + pago.monto, 0) + Number.EPSILON) * 100,
    ) / 100

    if (pagoEfectivo > 0) {
      if (entrada.efectivoRecibido === undefined) {
        throw new Error('Debes indicar el efectivo recibido para la parte en efectivo.')
      }
      if (entrada.efectivoRecibido < pagoEfectivo) {
        throw new Error('El efectivo recibido no puede ser menor que la parte en efectivo.')
      }
      efectivoRecibido = entrada.efectivoRecibido
      cambio = Math.round((efectivoRecibido - pagoEfectivo + Number.EPSILON) * 100) / 100
    } else {
      efectivoRecibido = null
      cambio = null
    }
  }

  return {
    clienteId: entrada.clienteId ?? null,
    nitReceptor: entrada.nitReceptor ?? null,
    nombreReceptor: entrada.nombreReceptor ?? null,
    direccionReceptor: entrada.direccionReceptor ?? null,
    descuento,
    impuesto,
    subtotal,
    total,
    metodoPago: entrada.metodoPago,
    efectivoRecibido,
    cambio,
    pagos,
    items,
  }
}

