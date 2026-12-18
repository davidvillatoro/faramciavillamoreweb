import { leerTexto } from './campos.js'

export const ESTADOS_LOTE_FORMULARIO = [
  'DISPONIBLE',
  'RESERVADO',
  'VENDIDO',
  'VENCIDO',
  'DAÑADO',
  'RETIRADO',
] as const

export type EstadoLoteFormulario = (typeof ESTADOS_LOTE_FORMULARIO)[number]

export type DatosLoteFormulario = {
  numero: string
  productoId: string
  fechaRecepcion: Date | null
  fechaVencimiento: Date | null
  cantidad: number
  cantidadDisponible: number
  precioCostoUnitario: number | null
  estado: EstadoLoteFormulario
}

export type DatosPresentacionEntradaFormulario = {
  presentacionId: string
  cantidad: number
  stockMinimo: number
  precioCosto: number | null
  ubicacion: string | null
  ordenFefo: number
}

export type DatosEntradaFormulario = {
  lote: DatosLoteFormulario
  presentaciones: DatosPresentacionEntradaFormulario[]
}

export type ErroresLoteFormulario = Partial<
  Record<keyof DatosLoteFormulario, string>
>

export type ErroresEntradaFormulario = {
  lote: ErroresLoteFormulario
  presentaciones: string[]
}

export type DatosEdicionLoteFormulario = {
  fechaRecepcion: Date | null
  fechaVencimiento: Date | null
  estado: EstadoLoteFormulario
}

export type ErroresEdicionLoteFormulario = Partial<
  Record<keyof DatosEdicionLoteFormulario, string>
>

const MAXIMO_PRESENTACIONES = 20
const PATRON_FECHA_CALENDARIO = /^(\d{4})-(\d{2})-(\d{2})$/

function parsearNumero(
  texto: string,
  etiqueta: string,
): { valor: number | null; error?: string } {
  if (texto.trim() === '') return { valor: null }

  const valor = Number(texto)

  if (!Number.isFinite(valor)) {
    return { valor: null, error: `${etiqueta} debe ser un número válido.` }
  }

  return { valor }
}

function parsearEntero(
  texto: string,
  etiqueta: string,
): { valor: number | null; error?: string } {
  if (texto.trim() === '') return { valor: null }

  const valor = Number(texto)

  if (!Number.isInteger(valor)) {
    return { valor: null, error: `${etiqueta} debe ser un entero.` }
  }

  return { valor }
}

function parsearFecha(
  texto: string,
  etiqueta: string,
): { valor: Date | null; error?: string } {
  if (texto.trim() === '') return { valor: null, error: `${etiqueta} es obligatoria.` }

  const valor = new Date(texto)

  if (Number.isNaN(valor.getTime())) {
    return { valor: null, error: `${etiqueta} no es válida.` }
  }

  return { valor }
}

export function validarEntradaInventario(formData: FormData): {
  datos: DatosEntradaFormulario
  errores: ErroresEntradaFormulario
} {
  const numero = leerTexto(formData, 'numero')
  const productoId = leerTexto(formData, 'productoId')
  const fechaRecepcionTexto = leerTexto(formData, 'fechaRecepcion')
  const fechaVencimientoTexto = leerTexto(formData, 'fechaVencimiento')
  const cantidadTexto = leerTexto(formData, 'cantidad')
  const cantidadDisponibleTexto = leerTexto(formData, 'cantidadDisponible')
  const precioCostoUnitarioTexto = leerTexto(formData, 'precioCostoUnitario')
  const estadoTexto = leerTexto(formData, 'estado')

  let fechaRecepcion: Date | null = new Date()
  let errorFechaRecepcion: string | undefined

  if (fechaRecepcionTexto !== '') {
    const resultado = parsearFecha(fechaRecepcionTexto, 'La fecha de recepción')
    fechaRecepcion = resultado.valor
    errorFechaRecepcion = resultado.error
  }

  const fechaVencimiento = parsearFecha(fechaVencimientoTexto, 'La fecha de vencimiento')

  const datos: DatosEntradaFormulario = {
    lote: {
      numero,
      productoId,
      fechaRecepcion,
      fechaVencimiento: fechaVencimiento.valor,
      cantidad: 0,
      cantidadDisponible: 0,
      precioCostoUnitario: null,
      estado: 'DISPONIBLE',
    },
    presentaciones: [],
  }

  const erroresLote: ErroresLoteFormulario = {}
  const erroresPresentaciones: string[] = []

  if (numero === '') {
    erroresLote.numero = 'El número de lote es obligatorio.'
  }

  if (productoId === '') {
    erroresLote.productoId = 'El producto es obligatorio.'
  }

  if (errorFechaRecepcion) {
    erroresLote.fechaRecepcion = errorFechaRecepcion
  }

  if (fechaVencimiento.error) {
    erroresLote.fechaVencimiento = fechaVencimiento.error
  } else if (
    fechaVencimiento.valor &&
    datos.lote.fechaRecepcion &&
    fechaVencimiento.valor <= datos.lote.fechaRecepcion
  ) {
    erroresLote.fechaVencimiento =
      'La fecha de vencimiento debe ser posterior a la fecha de recepción.'
  }

  if (cantidadTexto.trim() === '') {
    erroresLote.cantidad = 'La cantidad es obligatoria.'
  } else {
    const { valor, error } = parsearEntero(cantidadTexto, 'La cantidad')

    if (error) {
      erroresLote.cantidad = error
    } else if (valor === null || valor < 0) {
      erroresLote.cantidad = 'La cantidad debe ser un entero mayor o igual a 0.'
    } else {
      datos.lote.cantidad = valor
      datos.lote.cantidadDisponible = valor
    }
  }

  if (cantidadDisponibleTexto.trim() !== '') {
    const { valor, error } = parsearEntero(cantidadDisponibleTexto, 'La cantidad disponible')

    if (error) {
      erroresLote.cantidadDisponible = error
    } else if (valor === null || valor < 0) {
      erroresLote.cantidadDisponible = 'Debe ser un entero mayor o igual a 0.'
    } else if (valor > datos.lote.cantidad) {
      erroresLote.cantidadDisponible = 'No puede superar la cantidad del lote.'
    } else {
      datos.lote.cantidadDisponible = valor
    }
  }

  if (precioCostoUnitarioTexto.trim() !== '') {
    const { valor, error } = parsearNumero(precioCostoUnitarioTexto, 'El costo unitario')

    if (error) {
      erroresLote.precioCostoUnitario = error
    } else if (valor === null || valor < 0) {
      erroresLote.precioCostoUnitario = 'Debe ser mayor o igual a 0.'
    } else {
      datos.lote.precioCostoUnitario = valor
    }
  }

  if (estadoTexto !== '' && ESTADOS_LOTE_FORMULARIO.includes(estadoTexto as EstadoLoteFormulario)) {
    datos.lote.estado = estadoTexto as EstadoLoteFormulario
  }

  const totalTexto = leerTexto(formData, 'cantidadPresentaciones')
  const total = Number(totalTexto)

  if (!Number.isInteger(total) || total < 1 || total > MAXIMO_PRESENTACIONES) {
    erroresPresentaciones.push(`Debe registrar entre 1 y ${MAXIMO_PRESENTACIONES} presentaciones.`)
  } else {
    for (let indice = 0; indice < total; indice += 1) {
      const erroresFila: string[] = []
      const presentacionId = leerTexto(formData, `presentacionId-${indice}`)
      const cantidad = leerTexto(formData, `cantidad-${indice}`)
      const stockMinimo = leerTexto(formData, `stockMinimo-${indice}`)
      const precioCosto = leerTexto(formData, `precioCosto-${indice}`)
      const ubicacion = leerTexto(formData, `ubicacion-${indice}`)
      const ordenFefo = leerTexto(formData, `ordenFefo-${indice}`)

      if (presentacionId === '') {
        erroresFila.push('La presentación es obligatoria.')
      }

      const cantidadEntero = parsearEntero(cantidad, 'La cantidad')

      if (cantidad.trim() === '') {
        erroresFila.push('La cantidad es obligatoria.')
      } else if (cantidadEntero.error) {
        erroresFila.push(cantidadEntero.error)
      } else if (cantidadEntero.valor === null || cantidadEntero.valor < 0) {
        erroresFila.push('La cantidad debe ser un entero mayor o igual a 0.')
      }

      const stockMinimoEntero = parsearEntero(stockMinimo, 'El stock mínimo')

      if (stockMinimo !== '' && stockMinimoEntero.error) {
        erroresFila.push(stockMinimoEntero.error)
      } else if (stockMinimo !== '' && (stockMinimoEntero.valor === null || stockMinimoEntero.valor < 0)) {
        erroresFila.push('El stock mínimo debe ser un entero mayor o igual a 0.')
      }

      const precioCostoNumero = parsearNumero(precioCosto, 'El precio de costo')

      if (precioCosto !== '' && precioCostoNumero.error) {
        erroresFila.push(precioCostoNumero.error)
      } else if (precioCosto !== '' && (precioCostoNumero.valor === null || precioCostoNumero.valor < 0)) {
        erroresFila.push('El precio de costo debe ser mayor o igual a 0.')
      }

      const ordenFefoEntero = parsearEntero(ordenFefo, 'El orden FEFO')

      if (ordenFefo !== '' && ordenFefoEntero.error) {
        erroresFila.push(ordenFefoEntero.error)
      } else if (ordenFefo !== '' && (ordenFefoEntero.valor === null || ordenFefoEntero.valor < 0)) {
        erroresFila.push('El orden FEFO debe ser un entero mayor o igual a 0.')
      }

      if (erroresFila.length === 0) {
        datos.presentaciones.push({
          presentacionId,
          cantidad: cantidadEntero.valor ?? 0,
          stockMinimo: stockMinimoEntero.valor ?? 0,
          precioCosto: precioCostoNumero.valor,
          ubicacion: ubicacion === '' ? null : ubicacion,
          ordenFefo: ordenFefoEntero.valor ?? 0,
        })
      } else {
        erroresPresentaciones.push(
          `Presentación ${indice + 1}: ${erroresFila.join(' ')}`,
        )
      }
    }
  }

  if (
    erroresPresentaciones.length === 0 &&
    datos.presentaciones.reduce((suma, fila) => suma + fila.cantidad, 0) > datos.lote.cantidad
  ) {
    erroresPresentaciones.push('La suma de las presentaciones no puede superar la cantidad del lote.')
  }

  return {
    datos,
    errores: { lote: erroresLote, presentaciones: erroresPresentaciones },
  }
}

function parsearFechaCalendario(
  texto: string,
  etiqueta: string,
): { valor: Date | null; error?: string } {
  const coincidencia = PATRON_FECHA_CALENDARIO.exec(texto.trim())

  if (!coincidencia) {
    return { valor: null, error: `${etiqueta} no es válida.` }
  }

  const anio = Number(coincidencia[1])
  const mes = Number(coincidencia[2])
  const dia = Number(coincidencia[3])
  const valor = new Date(anio, mes - 1, dia)

  if (
    valor.getFullYear() !== anio ||
    valor.getMonth() !== mes - 1 ||
    valor.getDate() !== dia
  ) {
    return { valor: null, error: `${etiqueta} no es válida.` }
  }

  return { valor }
}

export function validarEdicionLote(formData: FormData): {
  datos: DatosEdicionLoteFormulario
  errores: ErroresEdicionLoteFormulario
} {
  const fechaRecepcionTexto = leerTexto(formData, 'fechaRecepcion')
  const fechaVencimientoTexto = leerTexto(formData, 'fechaVencimiento')
  const estadoTexto = leerTexto(formData, 'estado')

  const fechaRecepcion =
    fechaRecepcionTexto === ''
      ? { valor: null, error: 'La fecha de recepción es obligatoria.' }
      : parsearFechaCalendario(fechaRecepcionTexto, 'La fecha de recepción')
  const fechaVencimiento =
    fechaVencimientoTexto === ''
      ? { valor: null, error: 'La fecha de vencimiento es obligatoria.' }
      : parsearFechaCalendario(fechaVencimientoTexto, 'La fecha de vencimiento')

  const datos: DatosEdicionLoteFormulario = {
    fechaRecepcion: fechaRecepcion.valor,
    fechaVencimiento: fechaVencimiento.valor,
    estado: 'DISPONIBLE',
  }
  const errores: ErroresEdicionLoteFormulario = {}

  if (fechaRecepcion.error) {
    errores.fechaRecepcion = fechaRecepcion.error
  }

  if (fechaVencimiento.error) {
    errores.fechaVencimiento = fechaVencimiento.error
  } else if (
    fechaVencimiento.valor &&
    fechaRecepcion.valor &&
    fechaVencimiento.valor <= fechaRecepcion.valor
  ) {
    errores.fechaVencimiento =
      'La fecha de vencimiento debe ser posterior a la fecha de recepción.'
  }

  if (ESTADOS_LOTE_FORMULARIO.includes(estadoTexto as EstadoLoteFormulario)) {
    datos.estado = estadoTexto as EstadoLoteFormulario
  } else {
    errores.estado = 'El estado del lote no es válido.'
  }

  return { datos, errores }
}

export type DatosAjusteFormulario = {
  inventarioId: string
  tipo: 'aumento' | 'disminucion'
  cantidad: number
  motivo: string
}

export type ErroresAjusteFormulario = Partial<
  Record<keyof DatosAjusteFormulario, string>
>

export function validarAjusteInventario(formData: FormData): {
  datos: DatosAjusteFormulario
  errores: ErroresAjusteFormulario
} {
  const inventarioId = leerTexto(formData, 'inventarioId')
  const tipoTexto = leerTexto(formData, 'tipo')
  const cantidadTexto = leerTexto(formData, 'cantidad')
  const motivo = leerTexto(formData, 'motivo')

  const datos: DatosAjusteFormulario = {
    inventarioId,
    tipo: 'aumento',
    cantidad: 0,
    motivo,
  }

  const errores: ErroresAjusteFormulario = {}

  if (inventarioId === '') {
    errores.inventarioId = 'El inventario es obligatorio.'
  }

  if (tipoTexto !== 'aumento' && tipoTexto !== 'disminucion') {
    errores.tipo = 'Selecciona aumento o disminución.'
  } else {
    datos.tipo = tipoTexto
  }

  if (cantidadTexto.trim() === '') {
    errores.cantidad = 'La cantidad es obligatoria.'
  } else {
    const { valor, error } = parsearEntero(cantidadTexto, 'La cantidad')

    if (error) {
      errores.cantidad = error
    } else if (valor === null || valor <= 0) {
      errores.cantidad = 'La cantidad debe ser un entero mayor que 0.'
    } else {
      datos.cantidad = valor
    }
  }

  if (datos.tipo === 'disminucion' && motivo === '') {
    errores.motivo = 'El motivo de la merma es obligatorio.'
  }

  if (datos.tipo === 'aumento') {
    datos.motivo = ''
  }

  return { datos, errores }
}
