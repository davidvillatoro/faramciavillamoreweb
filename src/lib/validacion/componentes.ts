import { errorNombre, leerTexto, textoONulo } from './campos.js'

export type DatosComponente = {
  nombre: string
  descripcion: string | null
}

export type ErroresComponente = Partial<Record<keyof DatosComponente, string>>

export function validarComponente(formData: FormData): {
  datos: DatosComponente
  errores: ErroresComponente
} {
  const datos: DatosComponente = {
    nombre: leerTexto(formData, 'nombre'),
    descripcion: textoONulo(formData, 'descripcion'),
  }

  const errores: ErroresComponente = {}
  const errorNom = errorNombre(datos.nombre)

  if (errorNom) {
    errores.nombre = errorNom
  }

  return { datos, errores }
}
