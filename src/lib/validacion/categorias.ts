import { errorNombre, leerTextoNormalizado, textoNormalizadoONulo } from './campos.js'

export type DatosCategoria = {
  nombre: string
  descripcion: string | null
}

export type ErroresCategoria = Partial<Record<keyof DatosCategoria, string>>

export function validarCategoria(formData: FormData): {
  datos: DatosCategoria
  errores: ErroresCategoria
} {
  const datos: DatosCategoria = {
    nombre: leerTextoNormalizado(formData, 'nombre'),
    descripcion: textoNormalizadoONulo(formData, 'descripcion'),
  }

  const errores: ErroresCategoria = {}
  const errorNom = errorNombre(datos.nombre)

  if (errorNom) {
    errores.nombre = errorNom
  }

  return { datos, errores }
}
