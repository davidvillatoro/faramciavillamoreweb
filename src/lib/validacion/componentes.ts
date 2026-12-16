import { errorNombre, leerTextoNormalizado, textoNormalizadoONulo } from './campos.js'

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
    nombre: leerTextoNormalizado(formData, 'nombre'),
    descripcion: textoNormalizadoONulo(formData, 'descripcion'),
  }

  const errores: ErroresComponente = {}
  const errorNom = errorNombre(datos.nombre)

  if (errorNom) {
    errores.nombre = errorNom
  }

  return { datos, errores }
}
