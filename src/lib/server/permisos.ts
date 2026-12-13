import { error } from '@sveltejs/kit'
import type { UsuarioSesion } from './auth.js'

export type Rol = UsuarioSesion['rol']

const ROLES_QUE_PUEDEN_MODIFICAR: Rol[] = ['ADMIN', 'FARMACEUTICO']

export function puedeModificar(usuario: UsuarioSesion | null): boolean {
  return usuario !== null && ROLES_QUE_PUEDEN_MODIFICAR.includes(usuario.rol)
}

export function requerirAutenticado(usuario: UsuarioSesion | null): UsuarioSesion {
  if (!usuario) {
    error(401, 'Debes iniciar sesión para continuar.')
  }

  return usuario
}

export function requerirRol(
  usuario: UsuarioSesion | null,
  rolesPermitidos: Rol[],
): UsuarioSesion {
  const usuarioAutenticado = requerirAutenticado(usuario)

  if (!rolesPermitidos.includes(usuarioAutenticado.rol)) {
    error(403, 'No tienes permiso para realizar esta acción.')
  }

  return usuarioAutenticado
}

export function requerirPuedeModificar(usuario: UsuarioSesion | null): UsuarioSesion {
  return requerirRol(usuario, ROLES_QUE_PUEDEN_MODIFICAR)
}
