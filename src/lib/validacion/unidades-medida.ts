import { errorAbreviatura, errorNombre, leerTexto, leerTextoNormalizado } from './campos.js'

export const TIPOS_UNIDAD_MEDIDA = ['UNIDAD', 'PESO', 'VOLUMEN'] as const

export type TipoUnidadMedida = (typeof TIPOS_UNIDAD_MEDIDA)[number]

export type DatosUnidadMedida = {
  nombre: string
  abreviatura: string
  tipo: string
}

export type ErroresUnidadMedida = Partial<Record<keyof DatosUnidadMedida, string>>

export function esTipoUnidadMedida(valor: string): valor is TipoUnidadMedida {
  return (TIPOS_UNIDAD_MEDIDA as readonly string[]).includes(valor)
}

export function validarUnidadMedida(formData: FormData): {
  datos: DatosUnidadMedida
  errores: ErroresUnidadMedida
} {
  const datos: DatosUnidadMedida = {
    nombre: leerTextoNormalizado(formData, 'nombre'),
    abreviatura: leerTexto(formData, 'abreviatura'),
    tipo: leerTexto(formData, 'tipo'),
  }

  const errores: ErroresUnidadMedida = {}
  const errorNom = errorNombre(datos.nombre)
  const errorAbrev = errorAbreviatura(datos.abreviatura)

  if (errorNom) errores.nombre = errorNom
  if (errorAbrev) errores.abreviatura = errorAbrev
  if (!esTipoUnidadMedida(datos.tipo)) {
    errores.tipo = 'El tipo debe ser UNIDAD, PESO o VOLUMEN.'
  }

  return { datos, errores }
}
