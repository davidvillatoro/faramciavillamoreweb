import { normalizarTexto, normalizarTextoOpcional } from '#lib/texto.js'

export function leerTexto(formData: FormData, campo: string): string {
  const valor = formData.get(campo)
  return typeof valor === 'string' ? valor.trim() : ''
}

export function textoONulo(formData: FormData, campo: string): string | null {
  const texto = leerTexto(formData, campo)
  return texto === '' ? null : texto
}

export function leerTextoNormalizado(formData: FormData, campo: string): string {
  const valor = formData.get(campo)
  return typeof valor === 'string' ? normalizarTexto(valor) : ''
}

export function textoNormalizadoONulo(formData: FormData, campo: string): string | null {
  const valor = formData.get(campo)
  return typeof valor === 'string' ? normalizarTextoOpcional(valor) : null
}

export function emailNormalizadoONulo(formData: FormData, campo: string): string | null {
  const valor = formData.get(campo)
  if (typeof valor !== 'string') return null
  const texto = valor.trim().toLowerCase()
  return texto === '' ? null : texto
}

export function errorMaximo(
  valor: string | null,
  etiquetaCampo: string,
  maximo: number,
): string | undefined {
  if (valor !== null && valor.length > maximo) {
    return `${etiquetaCampo} debe tener máximo ${maximo} caracteres.`
  }

  return undefined
}

export function errorNombre(valor: string): string | undefined {
  if (valor === '') {
    return 'El nombre es obligatorio.'
  }

  if (valor.length < 2) {
    return 'El nombre debe tener al menos 2 caracteres.'
  }

  if (valor.length > 100) {
    return 'El nombre debe tener máximo 100 caracteres.'
  }

  return undefined
}

export function errorAbreviatura(valor: string): string | undefined {
  if (valor === '') {
    return 'La abreviatura es obligatoria.'
  }

  if (valor.length > 20) {
    return 'La abreviatura debe tener máximo 20 caracteres.'
  }

  return undefined
}

const PATRON_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function errorEmail(valor: string | null): string | undefined {
  if (valor !== null && !PATRON_EMAIL.test(valor)) {
    return 'El correo electrónico no tiene un formato válido.'
  }

  return undefined
}
