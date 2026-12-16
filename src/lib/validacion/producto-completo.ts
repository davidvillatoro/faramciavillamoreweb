import { normalizarTexto } from '#lib/texto.js'
import { leerTexto, textoONulo } from './campos.js'

export type DatosLoteNuevoFormulario = {
  numero: string
  fechaVencimiento: Date | null
  cantidad: number
  precioCostoUnitario: number | null
  ubicacion: string | null
  ordenFefo: number
}

export type DatosPresentacionCompletaFormulario = {
  id: string | null
  activo: boolean
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: number
  precioCosto: number | null
  margenPorcentaje: number | null
  codigoBarras: string | null
  stockMinimo: number
  lotesNuevos: DatosLoteNuevoFormulario[]
}

export type DatosProductoCompletoFormulario = {
  nombre: string
  descripcion: string
  codigo: string
  categoriaId: string
  laboratorioId: string
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  componenteIds: string[]
  presentaciones: DatosPresentacionCompletaFormulario[]
}

export type ErroresLoteNuevo = Partial<
  Record<
    'numero' | 'fechaVencimiento' | 'cantidad' | 'precioCostoUnitario' | 'ordenFefo',
    string
  >
>

export type ErroresPresentacionCompleta = Partial<
  Record<
    | 'tipoPresentacionId'
    | 'unidadMedidaId'
    | 'precioVenta'
    | 'precioCosto'
    | 'margenPorcentaje'
    | 'codigoBarras'
    | 'stockMinimo',
    string
  >
> & {
  lotesNuevos?: Record<number, ErroresLoteNuevo>
}

export type ErroresProductoCompleto = {
  producto: Partial<Record<'nombre' | 'codigo' | 'descripcion', string>>
  general: string[]
  presentaciones: Record<number, ErroresPresentacionCompleta>
}

const MAXIMO_PRESENTACIONES = 20
const MAXIMO_LOTES = 20
const MAXIMO_CODIGO = 50
const MAXIMO_CODIGO_BARRAS = 50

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
  if (texto.trim() === '') {
    return { valor: null, error: `${etiqueta} es obligatoria.` }
  }

  const valor = new Date(texto)

  if (Number.isNaN(valor.getTime())) {
    return { valor: null, error: `${etiqueta} no es válida.` }
  }

  return { valor }
}

export function validarProductoCompleto(formData: FormData): {
  datos: DatosProductoCompletoFormulario
  errores: ErroresProductoCompleto
} {
  const nombre = normalizarTexto(leerTexto(formData, 'nombre'))
  const descripcion = normalizarTexto(leerTexto(formData, 'descripcion'))
  const codigo = leerTexto(formData, 'codigo')
  const categoriaId = leerTexto(formData, 'categoriaId')
  const laboratorioId = leerTexto(formData, 'laboratorioId')
  const requiereReceta = formData.get('requiereReceta') === 'true'
  const controlEspecial = formData.get('controlEspecial') === 'true'
  const esServicio = formData.get('esServicio') === 'true'

  const componenteIds = [
    ...new Set(
      formData
        .getAll('componenteIds')
        .filter(
          (valor): valor is string => typeof valor === 'string' && valor.trim() !== '',
        ),
    ),
  ]

  const datos: DatosProductoCompletoFormulario = {
    nombre,
    descripcion,
    codigo,
    categoriaId,
    laboratorioId,
    requiereReceta,
    controlEspecial,
    esServicio,
    componenteIds,
    presentaciones: [],
  }

  const errores: ErroresProductoCompleto = {
    producto: {},
    general: [],
    presentaciones: {},
  }

  if (nombre === '') {
    errores.producto.nombre = 'El nombre es obligatorio.'
  } else if (nombre.length > 100) {
    errores.producto.nombre = 'El nombre debe tener máximo 100 caracteres.'
  }

  if (codigo.length > MAXIMO_CODIGO) {
    errores.producto.codigo = `El código debe tener máximo ${MAXIMO_CODIGO} caracteres.`
  }

  const totalTexto = leerTexto(formData, 'presentacionCount')
  const total = Number(totalTexto)

  if (!Number.isInteger(total) || total < 0 || total > MAXIMO_PRESENTACIONES) {
    errores.general.push(
      `Debe registrar entre 0 y ${MAXIMO_PRESENTACIONES} presentaciones.`,
    )
    return { datos, errores }
  }

  const codigosBarras = new Map<string, number[]>()
  const ahora = new Date()

  for (let indice = 0; indice < total; indice += 1) {
    const errPres: ErroresPresentacionCompleta = {}

    const id = textoONulo(formData, `pres-${indice}-id`)
    const activo = formData.get(`pres-${indice}-activo`) !== 'false'
    const tipoPresentacionId = leerTexto(formData, `pres-${indice}-tipoPresentacionId`)
    const unidadMedidaId = leerTexto(formData, `pres-${indice}-unidadMedidaId`)
    const precioVentaTexto = leerTexto(formData, `pres-${indice}-precioVenta`)
    const precioCostoTexto = leerTexto(formData, `pres-${indice}-precioCosto`)
    const margenTexto = leerTexto(formData, `pres-${indice}-margenPorcentaje`)
    const codigoBarrasTexto = leerTexto(formData, `pres-${indice}-codigoBarras`)
    const stockMinimoTexto = leerTexto(formData, `pres-${indice}-stockMinimo`)

    const presentacion: DatosPresentacionCompletaFormulario = {
      id,
      activo,
      tipoPresentacionId,
      unidadMedidaId,
      precioVenta: 0,
      precioCosto: null,
      margenPorcentaje: null,
      codigoBarras: codigoBarrasTexto === '' ? null : codigoBarrasTexto,
      stockMinimo: 0,
      lotesNuevos: [],
    }

    if (tipoPresentacionId === '') {
      errPres.tipoPresentacionId = 'El tipo de presentación es obligatorio.'
    }

    if (unidadMedidaId === '') {
      errPres.unidadMedidaId = 'La unidad de medida es obligatoria.'
    }

    if (precioVentaTexto.trim() === '') {
      errPres.precioVenta = 'El precio de venta es obligatorio.'
    } else {
      const { valor, error } = parsearNumero(precioVentaTexto, 'El precio de venta')

      if (error) {
        errPres.precioVenta = error
      } else if (valor === null || valor <= 0) {
        errPres.precioVenta = 'El precio de venta debe ser mayor que 0.'
      } else {
        presentacion.precioVenta = valor
      }
    }

    if (precioCostoTexto.trim() !== '') {
      const { valor, error } = parsearNumero(precioCostoTexto, 'El precio de costo')

      if (error) {
        errPres.precioCosto = error
      } else if (valor === null || valor < 0) {
        errPres.precioCosto = 'El precio de costo debe ser mayor o igual a 0.'
      } else {
        presentacion.precioCosto = valor
      }
    }

    if (margenTexto.trim() !== '') {
      const { valor, error } = parsearNumero(margenTexto, 'El margen porcentual')

      if (error) {
        errPres.margenPorcentaje = error
      } else if (valor === null || valor < -100) {
        errPres.margenPorcentaje = 'El margen debe ser mayor o igual a -100.'
      } else {
        presentacion.margenPorcentaje = valor
      }
    }

    if (codigoBarrasTexto.length > MAXIMO_CODIGO_BARRAS) {
      errPres.codigoBarras = `El código de barras debe tener máximo ${MAXIMO_CODIGO_BARRAS} caracteres.`
    } else if (codigoBarrasTexto !== '') {
      const indices = codigosBarras.get(codigoBarrasTexto) ?? []
      indices.push(indice)
      codigosBarras.set(codigoBarrasTexto, indices)
    }

    if (stockMinimoTexto.trim() === '') {
      presentacion.stockMinimo = 0
    } else {
      const { valor, error } = parsearEntero(stockMinimoTexto, 'El stock mínimo')

      if (error) {
        errPres.stockMinimo = error
      } else if (valor === null || valor < 0) {
        errPres.stockMinimo = 'El stock mínimo debe ser un entero mayor o igual a 0.'
      } else {
        presentacion.stockMinimo = valor
      }
    }

    const lotesTexto = leerTexto(formData, `pres-${indice}-loteNuevoCount`)
    const totalLotes = Number(lotesTexto)

    if (!Number.isInteger(totalLotes) || totalLotes < 0 || totalLotes > MAXIMO_LOTES) {
      errores.general.push(
        `La presentación ${indice + 1} admite entre 0 y ${MAXIMO_LOTES} lotes.`,
      )
    } else {
      for (let j = 0; j < totalLotes; j += 1) {
        const errLote: ErroresLoteNuevo = {}

        const numero = leerTexto(formData, `pres-${indice}-lote-${j}-numero`)
        const fechaTexto = leerTexto(formData, `pres-${indice}-lote-${j}-fechaVencimiento`)
        const cantidadTexto = leerTexto(formData, `pres-${indice}-lote-${j}-cantidad`)
        const costoTexto = leerTexto(formData, `pres-${indice}-lote-${j}-precioCostoUnitario`)
        const ubicacion = textoONulo(formData, `pres-${indice}-lote-${j}-ubicacion`)
        const ordenTexto = leerTexto(formData, `pres-${indice}-lote-${j}-ordenFefo`)

        const lote: DatosLoteNuevoFormulario = {
          numero,
          fechaVencimiento: null,
          cantidad: 0,
          precioCostoUnitario: null,
          ubicacion,
          ordenFefo: 0,
        }

        if (numero === '') {
          errLote.numero = 'El número de lote es obligatorio.'
        }

        const fecha = parsearFecha(fechaTexto, 'La fecha de vencimiento')

        if (fecha.error) {
          errLote.fechaVencimiento = fecha.error
        } else if (fecha.valor && fecha.valor <= ahora) {
          errLote.fechaVencimiento = 'La fecha de vencimiento debe ser futura.'
        } else {
          lote.fechaVencimiento = fecha.valor
        }

        if (cantidadTexto.trim() === '') {
          errLote.cantidad = 'La cantidad es obligatoria.'
        } else {
          const { valor, error } = parsearEntero(cantidadTexto, 'La cantidad')

          if (error) {
            errLote.cantidad = error
          } else if (valor === null || valor <= 0) {
            errLote.cantidad = 'La cantidad debe ser un entero mayor que 0.'
          } else {
            lote.cantidad = valor
          }
        }

        if (costoTexto.trim() !== '') {
          const { valor, error } = parsearNumero(costoTexto, 'El costo unitario')

          if (error) {
            errLote.precioCostoUnitario = error
          } else if (valor === null || valor < 0) {
            errLote.precioCostoUnitario = 'El costo unitario debe ser mayor o igual a 0.'
          } else {
            lote.precioCostoUnitario = valor
          }
        }

        if (ordenTexto.trim() !== '') {
          const { valor, error } = parsearEntero(ordenTexto, 'El orden FEFO')

          if (error) {
            errLote.ordenFefo = error
          } else if (valor === null || valor < 0) {
            errLote.ordenFefo = 'El orden FEFO debe ser un entero mayor o igual a 0.'
          } else {
            lote.ordenFefo = valor
          }
        }

        if (Object.keys(errLote).length > 0) {
          errPres.lotesNuevos = { ...(errPres.lotesNuevos ?? {}), [j]: errLote }
        }

        presentacion.lotesNuevos.push(lote)
      }
    }

    if (esServicio && presentacion.lotesNuevos.length > 0) {
      errores.general.push('Los productos de servicio no admiten lotes ni inventario.')
    }

    datos.presentaciones.push(presentacion)

    if (Object.keys(errPres).length > 0) {
      errores.presentaciones[indice] = errPres
    }
  }

  for (const [codigoBarras, indices] of codigosBarras) {
    if (indices.length < 2) continue

    for (const indice of indices) {
      const errPres = errores.presentaciones[indice] ?? {}
      errPres.codigoBarras = `El código de barras "${codigoBarras}" está repetido.`
      errores.presentaciones[indice] = errPres
    }
  }

  return { datos, errores }
}

export function hayErroresProductoCompleto(errores: ErroresProductoCompleto): boolean {
  return (
    errores.general.length > 0 ||
    Object.keys(errores.producto).length > 0 ||
    Object.keys(errores.presentaciones).length > 0
  )
}

export function aDatosProductoCompleto(datos: DatosProductoCompletoFormulario) {
  return {
    nombre: datos.nombre,
    descripcion: datos.descripcion,
    codigo: datos.codigo,
    requiereReceta: datos.requiereReceta,
    controlEspecial: datos.controlEspecial,
    esServicio: datos.esServicio,
    categoriaId: datos.categoriaId === '' ? null : datos.categoriaId,
    laboratorioId: datos.laboratorioId === '' ? null : datos.laboratorioId,
    componenteIds: datos.componenteIds,
    presentaciones: datos.presentaciones.map((presentacion) => ({
      id: presentacion.id,
      activo: presentacion.activo,
      tipoPresentacionId: presentacion.tipoPresentacionId,
      unidadMedidaId: presentacion.unidadMedidaId,
      precioVenta: presentacion.precioVenta,
      precioCosto: presentacion.precioCosto,
      margenPorcentaje: presentacion.margenPorcentaje,
      codigoBarras: presentacion.codigoBarras,
      stockMinimo: presentacion.stockMinimo,
      lotesNuevos: presentacion.lotesNuevos
        .filter((lote) => lote.fechaVencimiento !== null)
        .map((lote) => ({
          numero: lote.numero,
          fechaVencimiento: lote.fechaVencimiento as Date,
          cantidad: lote.cantidad,
          precioCostoUnitario: lote.precioCostoUnitario,
          ubicacion: lote.ubicacion,
          ordenFefo: lote.ordenFefo,
        })),
    })),
  }
}

export type LoteNuevoEstadoFormulario = {
  clave: string
  numero: string
  fechaVencimiento: string
  cantidad: string
  precioCostoUnitario: string
  ubicacion: string
  ordenFefo: string
}

export type LoteExistenteEstadoFormulario = {
  loteId: string
  inventarioId: string
  numero: string
  fechaVencimiento: Date
  cantidad: number
  ubicacion: string | null
}

export type PresentacionEstadoFormulario = {
  clave: string
  id: string | null
  activo: boolean
  tipoPresentacionId: string
  unidadMedidaId: string
  precioVenta: string
  precioCosto: string
  margenPorcentaje: string
  codigoBarras: string
  stockMinimo: string
  stockActual: number
  lotesExistentes: LoteExistenteEstadoFormulario[]
  lotesNuevos: LoteNuevoEstadoFormulario[]
}

export function crearLoteNuevoEstado(): LoteNuevoEstadoFormulario {
  return {
    clave: crypto.randomUUID(),
    numero: '',
    fechaVencimiento: '',
    cantidad: '',
    precioCostoUnitario: '',
    ubicacion: '',
    ordenFefo: '0',
  }
}

export function crearPresentacionEstado(): PresentacionEstadoFormulario {
  return {
    clave: crypto.randomUUID(),
    id: null,
    activo: true,
    tipoPresentacionId: '',
    unidadMedidaId: '',
    precioVenta: '',
    precioCosto: '',
    margenPorcentaje: '',
    codigoBarras: '',
    stockMinimo: '0',
    stockActual: 0,
    lotesExistentes: [],
    lotesNuevos: [],
  }
}
