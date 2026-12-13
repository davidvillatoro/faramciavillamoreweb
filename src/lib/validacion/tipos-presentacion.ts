import { errorAbreviatura, errorNombre, leerTexto, textoONulo } from './campos.js'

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
    nombre: leerTexto(formData, 'nombre'),
    abreviatura: leerTexto(formData, 'abreviatura'),
    descripcion: textoONulo(formData, 'descripcion'),
  }

  const errores: ErroresTipoPresentacion = {}
  const errorNom = errorNombre(datos.nombre)
  const errorAbrev = errorAbreviatura(datos.abreviatura)

  if (errorNom) errores.nombre = errorNom
  if (errorAbrev) errores.abreviatura = errorAbrev

  return { datos, errores }
}
