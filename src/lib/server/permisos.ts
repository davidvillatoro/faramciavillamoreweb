import { error } from '@sveltejs/kit'
import type { UsuarioSesion } from './auth.js'

export type Rol = UsuarioSesion['rol']

export const SIN_PERMISO = 'No tienes permiso para realizar esta acción.' as const

export type Permiso =
  | 'inicio.ver'
  | 'catalogos.ver'
  | 'catalogos.modificar'
  | 'productos.ver'
  | 'productos.modificar'
  | 'solicitudes.ver'
  | 'solicitudes.modificar'
  | 'inventario.ver'
  | 'inventario.modificar'
  | 'pos.vender'
  | 'pos.descuento'
  | 'pos.editarPrecio'
  | 'ventas.ver'
  | 'ventas.anular'
  | 'ventas.reimprimir'
  | 'reportes.ver'
  | 'reportes.exportar'
  | 'usuarios.ver'
  | 'usuarios.modificar'
  | 'configuracion.ver'
  | 'configuracion.modificar'
  | 'fel.ver'
  | 'fel.modificar'

const MATRIZ_PERMISOS: Record<Permiso, readonly Rol[]> = {
  'inicio.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'catalogos.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'catalogos.modificar': ['ADMIN'],
  'productos.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'productos.modificar': ['ADMIN', 'FARMACEUTICO'],
  'solicitudes.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'solicitudes.modificar': ['ADMIN'],
  'inventario.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'inventario.modificar': ['ADMIN', 'FARMACEUTICO'],
  'pos.vender': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'pos.descuento': ['ADMIN', 'FARMACEUTICO'],
  'pos.editarPrecio': ['ADMIN', 'FARMACEUTICO'],
  'ventas.ver': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'ventas.anular': ['ADMIN', 'FARMACEUTICO'],
  'ventas.reimprimir': ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
  'reportes.ver': ['ADMIN'],
  'reportes.exportar': ['ADMIN'],
  'usuarios.ver': ['ADMIN'],
  'usuarios.modificar': ['ADMIN'],
  'configuracion.ver': ['ADMIN'],
  'configuracion.modificar': ['ADMIN'],
  'fel.ver': ['ADMIN'],
  'fel.modificar': ['ADMIN'],
}

const ROLES_QUE_PUEDEN_MODIFICAR: readonly Rol[] = ['ADMIN', 'FARMACEUTICO']
const ROLES_QUE_PUEDEN_VENDER: readonly Rol[] = ['ADMIN', 'CAJERO', 'FARMACEUTICO']
const ROLES_QUE_PUEDEN_GESTIONAR_PRECIO_DESCUENTO_VENTA: readonly Rol[] = ['ADMIN', 'FARMACEUTICO']
const ROLES_QUE_PUEDEN_ANULAR_VENTA: readonly Rol[] = ['ADMIN', 'FARMACEUTICO']

export function puede(rol: Rol, permiso: Permiso): boolean {
  return MATRIZ_PERMISOS[permiso].includes(rol)
}

export function puedeModificarDatos(rol: Rol): boolean {
  return ROLES_QUE_PUEDEN_MODIFICAR.includes(rol)
}

export function puedeModificar(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puedeModificarDatos(usuario.rol)
}

export function puedeCrearVenta(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'pos.vender')
}

export function puedeEditarPrecioVenta(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'pos.editarPrecio')
}

export function puedeAplicarDescuentoVenta(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'pos.descuento')
}

export function puedeAnularVenta(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'ventas.anular')
}

export function puedeExportarReportes(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'reportes.exportar')
}

export function puedeVerUsuarios(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'usuarios.ver')
}

export function puedeModificarSolicitudes(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && puede(usuario.rol, 'solicitudes.modificar')
}

export function requerirAutenticado(usuario: UsuarioSesion | null): UsuarioSesion {
  if (!usuario) {
    error(401, 'Debes iniciar sesión para continuar.')
  }

  return usuario
}

export function requerirSesion(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirAutenticado(usuario)
}

export function requerirRol(
  usuario: UsuarioSesion | null,
  rolesPermitidos: readonly Rol[],
): UsuarioSesion {
  const usuarioAutenticado = requerirAutenticado(usuario)

  if (!rolesPermitidos.includes(usuarioAutenticado.rol)) {
    error(403, SIN_PERMISO)
  }

  return usuarioAutenticado
}

export function requerirAdmin(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirRol(usuario, ['ADMIN'])
}

export function requerirPuedeModificar(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirRol(usuario, ROLES_QUE_PUEDEN_MODIFICAR)
}

export function requerirPuedeCrearVenta(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirRol(usuario, ROLES_QUE_PUEDEN_VENDER)
}

export function requerirPuedeAnularVenta(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirRol(usuario, ROLES_QUE_PUEDEN_ANULAR_VENTA)
}

export function requerirPuedeExportarReportes(usuario: UsuarioSesion | null): UsuarioSesion {
  const usuarioAutenticado = requerirAutenticado(usuario)

  if (!puede(usuarioAutenticado.rol, 'reportes.exportar')) {
    error(403, SIN_PERMISO)
  }

  return usuarioAutenticado
}

export function requerirPuedeVerSolicitudes(usuario: UsuarioSesion | null): UsuarioSesion {
  const usuarioAutenticado = requerirAutenticado(usuario)

  if (!puede(usuarioAutenticado.rol, 'solicitudes.ver')) {
    error(403, SIN_PERMISO)
  }

  return usuarioAutenticado
}

export function requerirPuedeModificarSolicitudes(usuario: UsuarioSesion | null): UsuarioSesion {
  const usuarioAutenticado = requerirAutenticado(usuario)

  if (!puede(usuarioAutenticado.rol, 'solicitudes.modificar')) {
    error(403, SIN_PERMISO)
  }

  return usuarioAutenticado
}
