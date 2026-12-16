import { errorAbreviatura, errorNombre, leerTexto, leerTextoNormalizado, textoNormalizadoONulo } from './campos.js'

export type DatosTipoPresentacion = {
  nombre: string
  abreviatura: string
  descripcion: string | null
}

export type ErroresTipoPresentacion = Partial<
  Record<keyof DatosTipoPresentacion, string>
>

export function validarTipoPresentacion(formData: FormData): {
  datos: DatosTipoPresentacion
  errores: ErroresTipoPresentacion
} {
  const datos: DatosTipoPresentacion = {
    nombre: leerTextoNormalizado(formData, 'nombre'),
    abreviatura: leerTexto(formData, 'abreviatura'),
    descripcion: textoNormalizadoONulo(formData, 'descripcion'),
  }

  const errores: ErroresTipoPresentacion = {}
  const errorNom = errorNombre(datos.nombre)
  const errorAbrev = errorAbreviatura(datos.abreviatura)

  if (errorNom) errores.nombre = errorNom
  if (errorAbrev) errores.abreviatura = errorAbrev

  return { datos, errores }
}
