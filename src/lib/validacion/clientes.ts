import { errorEmail, errorMaximo, errorNombre, leerTexto, textoONulo } from './campos.js'

export type DatosCliente = {
  nombre: string
  cedula: string | null
  telefono: string | null
  email: string | null
  direccion: string | null
}

export type ErroresCliente = Partial<Record<keyof DatosCliente, string>>

const CEDULA_MAXIMA = 30
const TELEFONO_MAXIMO = 30

export function validarCliente(formData: FormData): {
  datos: DatosCliente
  errores: ErroresCliente
} {
  const datos: DatosCliente = {
    nombre: leerTexto(formData, 'nombre'),
    cedula: textoONulo(formData, 'cedula'),
    telefono: textoONulo(formData, 'telefono'),
    email: textoONulo(formData, 'email'),
    direccion: textoONulo(formData, 'direccion'),
  }

  const errores: ErroresCliente = {}
  const errorNom = errorNombre(datos.nombre)
  const errorCed = errorMaximo(datos.cedula, 'La cédula', CEDULA_MAXIMA)
  const errorTel = errorMaximo(datos.telefono, 'El teléfono', TELEFONO_MAXIMO)
  const errorCorreo = errorEmail(datos.email)

  if (errorNom) errores.nombre = errorNom
  if (errorCed) errores.cedula = errorCed
  if (errorTel) errores.telefono = errorTel
  if (errorCorreo) errores.email = errorCorreo

  return { datos, errores }
}
