import { normalizarTexto } from '#lib/texto.js'
import { leerTexto } from './campos.js'

export const LONGITUD_MINIMA_NOMBRE_SOLICITUD = 2
export const LONGITUD_MAXIMA_NOMBRE_SOLICITUD = 150

export type DatosSolicitud = {
  nombre: string
}

export type ErroresSolicitud = Partial<Record<'nombre', string>>

export function validarSolicitud(formData: FormData): {
  datos: DatosSolicitud
  errores: ErroresSolicitud
} {
  const nombre = normalizarTexto(leerTexto(formData, 'nombre'))

  const datos: DatosSolicitud = { nombre }
  const errores: ErroresSolicitud = {}

  if (nombre === '') {
    errores.nombre = 'El nombre es obligatorio.'
  } else if (nombre.length < LONGITUD_MINIMA_NOMBRE_SOLICITUD) {
    errores.nombre = `El nombre debe tener al menos ${LONGITUD_MINIMA_NOMBRE_SOLICITUD} caracteres.`
  } else if (nombre.length > LONGITUD_MAXIMA_NOMBRE_SOLICITUD) {
    errores.nombre = `El nombre debe tener máximo ${LONGITUD_MAXIMA_NOMBRE_SOLICITUD} caracteres.`
  }

  return { datos, errores }
}
