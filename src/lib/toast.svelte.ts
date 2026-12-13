export type TipoToast = 'exito' | 'error'

export type Toast = {
  id: string
  mensaje: string
  tipo: TipoToast
}

const DURACION_TOAST_MS = 4500

export const estadoToasts = $state<{ elementos: Toast[] }>({ elementos: [] })

export function mostrarToast(mensaje: string, tipo: TipoToast = 'exito'): void {
  const toast: Toast = {
    id: crypto.randomUUID(),
    mensaje,
    tipo,
  }

  estadoToasts.elementos = [...estadoToasts.elementos, toast]

  setTimeout(() => {
    cerrarToast(toast.id)
  }, DURACION_TOAST_MS)
}

export function cerrarToast(id: string): void {
  estadoToasts.elementos = estadoToasts.elementos.filter((toast) => toast.id !== id)
}
