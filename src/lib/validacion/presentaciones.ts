import { errorMaximo, leerTexto } from './campos.js'

export type DatosPresentacion = {
  productoId: string
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: number
  precioCosto: number | null
  codigoBarras: string | null
  margenPorcentaje: number | null
  stockMinimo: number
  activo: boolean
}

export type ErroresPresentacion = Partial<
  Record<keyof DatosPresentacion, string>
>

function parsearNumero(
  texto: string,
  etiquetaCampo: string,
): { valor: number | null; error?: string } {
  if (texto.trim() === '') return { valor: null }

  const valor = Number(texto)

  if (!Number.isFinite(valor)) {
    return { valor: null, error: `${etiquetaCampo} debe ser un número válido.` }
  }

  return { valor }
}

function parsearEntero(
  texto: string,
  etiquetaCampo: string,
): { valor: number | null; error?: string } {
  if (texto.trim() === '') return { valor: null }

  const valor = Number(texto)

  if (!Number.isInteger(valor)) {
    return { valor: null, error: `${etiquetaCampo} debe ser un entero.` }
  }

  return { valor }
}

export function validarPresentacion(formData: FormData): {
  datos: DatosPresentacion
  errores: ErroresPresentacion
} {
  const productoId = leerTexto(formData, 'productoId')
  const tipoPresentacionId = leerTexto(formData, 'tipoPresentacionId')
  const unidadMedidaId = leerTexto(formData, 'unidadMedidaId')
  const precioVentaTexto = leerTexto(formData, 'precioVenta')
  const precioCostoTexto = leerTexto(formData, 'precioCosto')
  const margenPorcentajeTexto = leerTexto(formData, 'margenPorcentaje')
  const codigoBarras = leerTexto(formData, 'codigoBarras')
  const stockMinimoTexto = leerTexto(formData, 'stockMinimo')
  const activo = formData.get('activo') === 'true'

  const datos: DatosPresentacion = {
    productoId,
    tipoPresentacionId,
    unidadMedidaId,
    precioVenta: 0,
    precioCosto: null,
    codigoBarras: codigoBarras === '' ? null : codigoBarras,
    margenPorcentaje: null,
    stockMinimo: 0,
    activo,
  }

  const errores: ErroresPresentacion = {}

  if (productoId === '') {
    errores.productoId = 'El producto es obligatorio.'
  }

  if (tipoPresentacionId === '') {
    errores.tipoPresentacionId = 'El tipo de presentación es obligatorio.'
  }

  if (unidadMedidaId === '') {
    errores.unidadMedidaId = 'La unidad de medida es obligatoria.'
  }

  if (precioVentaTexto.trim() === '') {
    errores.precioVenta = 'El precio de venta es obligatorio.'
  } else {
    const { valor, error } = parsearNumero(precioVentaTexto, 'El precio de venta')

    if (error) {
      errores.precioVenta = error
    } else if (valor === null || valor <= 0) {
      errores.precioVenta = 'El precio de venta debe ser mayor que 0.'
    } else {
      datos.precioVenta = valor
    }
  }

  if (precioCostoTexto.trim() !== '') {
    const { valor, error } = parsearNumero(precioCostoTexto, 'El precio de costo')

    if (error) {
      errores.precioCosto = error
    } else if (valor === null || valor < 0) {
      errores.precioCosto = 'El precio de costo debe ser mayor o igual a 0.'
    } else {
      datos.precioCosto = valor
    }
  }

  if (margenPorcentajeTexto.trim() !== '') {
    const { valor, error } = parsearNumero(margenPorcentajeTexto, 'El margen porcentual')

    if (error) {
      errores.margenPorcentaje = error
    } else if (valor === null || valor < -100) {
      errores.margenPorcentaje = 'El margen porcentual debe ser mayor o igual a -100.'
    } else {
      datos.margenPorcentaje = valor
    }
  }

  if (codigoBarras !== '' && errorMaximo(codigoBarras, 'El código de barras', 50)) {
    errores.codigoBarras = 'El código de barras debe tener máximo 50 caracteres.'
  }

  if (stockMinimoTexto.trim() === '') {
    errores.stockMinimo = 'El stock mínimo es obligatorio.'
  } else {
    const { valor, error } = parsearEntero(stockMinimoTexto, 'El stock mínimo')

    if (error) {
      errores.stockMinimo = error
    } else if (valor === null || valor < 0) {
      errores.stockMinimo = 'El stock mínimo debe ser un entero mayor o igual a 0.'
    } else {
      datos.stockMinimo = valor
    }
  }

  return { datos, errores }
}
