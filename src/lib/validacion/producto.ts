import { errorMaximo, errorNombre, leerTexto } from './campos.js'

export type DatosProducto = {
  nombre: string
  descripcion: string
  codigo: string
  requiereReceta: boolean
  controlEspecial: boolean
  esServicio: boolean
  categoriaId: string
  laboratorioId: string
}

export type ErroresProducto = Partial<Record<keyof DatosProducto, string>>

export function validarProducto(formData: FormData): {
  datos: DatosProducto
  errores: ErroresProducto
} {
  const datos: DatosProducto = {
    nombre: leerTexto(formData, 'nombre'),
    descripcion: leerTexto(formData, 'descripcion'),
    codigo: leerTexto(formData, 'codigo'),
    requiereReceta: formData.get('requiereReceta') === 'true',
    controlEspecial: formData.get('controlEspecial') === 'true',
    esServicio: formData.get('esServicio') === 'true',
    categoriaId: leerTexto(formData, 'categoriaId'),
    laboratorioId: leerTexto(formData, 'laboratorioId'),
  }

  const errores: ErroresProducto = {}
  const errorNombreVal = errorNombre(datos.nombre)

  if (errorNombreVal) errores.nombre = errorNombreVal

  if (datos.codigo !== '') {
    const errorCodigo = errorMaximo(datos.codigo, 'El código', 50)

    if (errorCodigo) errores.codigo = errorCodigo
  }

  return { datos, errores }
}
