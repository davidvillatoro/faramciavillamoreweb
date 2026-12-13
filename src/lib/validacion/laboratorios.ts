import { errorEmail, errorMaximo, errorNombre, leerTexto, textoONulo } from './campos.js'

export type DatosLaboratorio = {
  nombre: string
  pais: string | null
  contacto: string | null
  telefono: string | null
  email: string | null
}

export type ErroresLaboratorio = Partial<Record<keyof DatosLaboratorio, string>>

const TELEFONO_MAXIMO = 30

export function validarLaboratorio(formData: FormData): {
  datos: DatosLaboratorio
  errores: ErroresLaboratorio
} {
  const datos: DatosLaboratorio = {
    nombre: leerTexto(formData, 'nombre'),
    pais: textoONulo(formData, 'pais'),
    contacto: textoONulo(formData, 'contacto'),
    telefono: textoONulo(formData, 'telefono'),
    email: textoONulo(formData, 'email'),
  }

  const errores: ErroresLaboratorio = {}
  const errorNom = errorNombre(datos.nombre)
  const errorTel = errorMaximo(datos.telefono, 'El teléfono', TELEFONO_MAXIMO)
  const errorCorreo = errorEmail(datos.email)

  if (errorNom) errores.nombre = errorNom
  if (errorTel) errores.telefono = errorTel
  if (errorCorreo) errores.email = errorCorreo

  return { datos, errores }
}
