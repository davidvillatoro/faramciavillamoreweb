import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { requerirAdmin } from '#lib/server/permisos.js'
import {
  alternarActivo,
  borrarSesionesUsuario,
  cambiarRol,
  contarAdminsActivos,
  crearUsuario,
  emailDisponible,
  listarUsuarios,
  obtenerUsuario,
  resetPassword,
  actualizarUsuario,
  usuarioTieneVentas,
} from '#lib/server/usuarios.js'
import { esRolValido, validarPasswordNueva, validarUsuario } from '#lib/validacion/usuario.js'

const MENSAJE_ERROR_GENERICO = 'Ocurrió un error inesperado. Intenta de nuevo.'

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : MENSAJE_ERROR_GENERICO
}

function leerTexto(formData: FormData, clave: string): string {
  const valor = formData.get(clave)
  return typeof valor === 'string' ? valor.trim() : ''
}

export const load: PageServerLoad = async ({ locals, url }) => {
  requerirAdmin(locals.usuario)

  const busqueda = url.searchParams.get('q')?.trim() ?? ''
  const rolParam = url.searchParams.get('rol') ?? 'TODOS'
  const activoParam = url.searchParams.get('activo') ?? 'todos'

  const rol = esRolValido(rolParam) ? rolParam : 'TODOS'
  const activo =
    activoParam === 'activos' || activoParam === 'inactivos' ? activoParam : 'todos'

  const usuarios = await listarUsuarios({ busqueda, rol, activo })

  return {
    usuarios,
    busqueda,
    filtroRol: rol,
    filtroActivo: activo,
  }
}

export const actions = {
  crear: async ({ request, locals }) => {
    requerirAdmin(locals.usuario)

    const formData = await request.formData()
    const { datos, errores } = validarUsuario(formData)
    const { password, errores: erroresPassword } = validarPasswordNueva(formData)
    const erroresCompletos = { ...errores, ...erroresPassword }

    if (Object.keys(erroresCompletos).length > 0) {
      return fail(400, {
        crearAbierto: true,
        errores: erroresCompletos,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    if (!(await emailDisponible(datos.email))) {
      return fail(400, {
        crearAbierto: true,
        error: 'Ya existe un usuario con ese correo.',
        errores: { email: 'Ya existe un usuario con ese correo.' },
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    try {
      await crearUsuario({
        nombre: datos.nombre,
        email: datos.email,
        password,
        rol: datos.rol,
        activo: datos.activo,
      })
    } catch (error) {
      return fail(400, {
        crearAbierto: true,
        error: mensajeDeError(error),
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    return { exito: 'Usuario creado correctamente.' }
  },

  actualizar: async ({ request, locals }) => {
    const admin = requerirAdmin(locals.usuario)

    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const { datos, errores } = validarUsuario(formData)

    if (!id) {
      return fail(400, { error: 'Falta el identificador del usuario.', actualizarAbierto: true })
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, {
        actualizarAbierto: true,
        errores,
        id,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    const existente = await obtenerUsuario(id)
    if (!existente) {
      return fail(404, { error: 'El usuario no existe.', actualizarAbierto: true, id })
    }

    if (!(await emailDisponible(datos.email, id))) {
      return fail(400, {
        actualizarAbierto: true,
        error: 'Ya existe un usuario con ese correo.',
        errores: { email: 'Ya existe un usuario con ese correo.' },
        id,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    const seQuitaAdmin = existente.rol === 'ADMIN' && datos.rol !== 'ADMIN'
    const seDesactivaAdmin = existente.rol === 'ADMIN' && existente.activo && !datos.activo
    if (seQuitaAdmin || seDesactivaAdmin) {
      const adminsActivos = await contarAdminsActivos(id)
      if (adminsActivos < 1) {
        return fail(400, {
          actualizarAbierto: true,
          error: 'No puedes quitar o desactivar al último administrador activo.',
          id,
          nombre: datos.nombre,
          email: datos.email,
          rol: datos.rol,
          activo: datos.activo,
        })
      }
    }

    if (id === admin.id && !datos.activo) {
      return fail(400, {
        actualizarAbierto: true,
        error: 'No puedes desactivar tu propio usuario.',
        id,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    if (id === admin.id && datos.rol !== 'ADMIN') {
      return fail(400, {
        actualizarAbierto: true,
        error: 'No puedes quitarte tu propio rol de administrador.',
        id,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    try {
      await actualizarUsuario(id, datos)

      if (!datos.activo && existente.activo) {
        await borrarSesionesUsuario(id)
      }
      if (datos.rol !== existente.rol) {
        await borrarSesionesUsuario(id)
      }
    } catch (error) {
      return fail(400, {
        actualizarAbierto: true,
        error: mensajeDeError(error),
        id,
        nombre: datos.nombre,
        email: datos.email,
        rol: datos.rol,
        activo: datos.activo,
      })
    }

    return { exito: 'Usuario actualizado correctamente.' }
  },

  alternarActivo: async ({ request, locals }) => {
    const admin = requerirAdmin(locals.usuario)
    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const activoActual = formData.get('activoActual') === 'true'
    const nuevoEstado = !activoActual

    if (!id) return fail(400, { error: 'Falta el identificador del usuario.' })

    const existente = await obtenerUsuario(id)
    if (!existente) return fail(404, { error: 'El usuario no existe.' })

    if (id === admin.id && !nuevoEstado) {
      return fail(400, { error: 'No puedes desactivar tu propio usuario.' })
    }

    if (existente.rol === 'ADMIN' && existente.activo && !nuevoEstado) {
      const adminsActivos = await contarAdminsActivos(id)
      if (adminsActivos < 1) {
        return fail(400, { error: 'No puedes desactivar al último administrador activo.' })
      }
    }

    if (!nuevoEstado && (await usuarioTieneVentas(id))) {
      // soft-delete permitido (activo=false) incluso con ventas; no borrado físico.
    }

    try {
      await alternarActivo(id, nuevoEstado)
      if (!nuevoEstado) {
        await borrarSesionesUsuario(id)
      }
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }

    return { exito: nuevoEstado ? 'Usuario activado correctamente.' : 'Usuario desactivado correctamente.' }
  },

  resetPassword: async ({ request, locals }) => {
    requerirAdmin(locals.usuario)
    const formData = await request.formData()
    const id = leerTexto(formData, 'id')
    const { password, errores } = validarPasswordNueva(formData)

    if (!id) {
      return fail(400, { resetAbierto: true, error: 'Falta el identificador del usuario.' })
    }

    if (Object.keys(errores).length > 0) {
      return fail(400, { resetAbierto: true, id, errores })
    }

    const existente = await obtenerUsuario(id)
    if (!existente) {
      return fail(404, { resetAbierto: true, id, error: 'El usuario no existe.' })
    }

    try {
      await resetPassword(id, password)
    } catch (error) {
      return fail(400, { resetAbierto: true, id, error: mensajeDeError(error) })
    }

    return { exito: 'Contraseña actualizada. Las sesiones del usuario fueron cerradas.' }
  },

  cerrarSesiones: async ({ request, locals }) => {
    requerirAdmin(locals.usuario)
    const formData = await request.formData()
    const id = leerTexto(formData, 'id')

    if (!id) return fail(400, { error: 'Falta el identificador del usuario.' })

    const existente = await obtenerUsuario(id)
    if (!existente) return fail(404, { error: 'El usuario no existe.' })

    try {
      await borrarSesionesUsuario(id)
    } catch (error) {
      return fail(400, { error: mensajeDeError(error) })
    }

    return { exito: 'Sesiones del usuario cerradas correctamente.' }
  },
} satisfies Actions
