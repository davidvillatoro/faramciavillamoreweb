import { fail, redirect } from '@sveltejs/kit'
import { dev } from '$app/env'
import { sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import type { Actions, PageServerLoad } from './$types'
import { usuarios } from '../../schema.js'
import { baseDatos } from '#lib/server/db.js'
import {
  borrarSesionesExpiradas,
  crearSesion,
  DURACION_SESION_SEGUNDOS,
  NOMBRE_COOKIE_SESION,
  type UsuarioSesion,
} from '#lib/server/auth.js'

export const load: PageServerLoad = async ({ locals }) => {
  if (locals.usuario) {
    redirect(303, '/')
  }
}

const MAX_INTENTOS_FALLIDOS = 5
const BLOQUEO_MS = 15 * 60 * 1000
const MENSAJE_CREDENCIALES = 'Credenciales incorrectas.'
const MENSAJE_BLOQUEO = 'Demasiados intentos. El acceso está bloqueado por 15 minutos.'

type IntentoFallido = {
  intentos: number
  bloqueadoHasta: number
}

const intentosFallidos = new Map<string, IntentoFallido>()

function estaBloqueado(correo: string): boolean {
  const registro = intentosFallidos.get(correo)
  if (!registro) return false

  const ahora = Date.now()
  if (registro.bloqueadoHasta > ahora) return true

  if (registro.bloqueadoHasta && registro.bloqueadoHasta <= ahora) {
    intentosFallidos.delete(correo)
  }

  return false
}

function registrarIntentoFallido(correo: string): void {
  const registroActual = intentosFallidos.get(correo)
  const intentos = (registroActual?.intentos ?? 0) + 1
  const bloqueadoHasta = intentos >= MAX_INTENTOS_FALLIDOS ? Date.now() + BLOQUEO_MS : 0

  intentosFallidos.set(correo, { intentos, bloqueadoHasta })
}

export const actions = {
  login: async ({ cookies, request, locals }) => {
    const datosFormulario = await request.formData()
    const correoEntrada = datosFormulario.get('email')
    const claveEntrada = datosFormulario.get('password')

    const correo = (typeof correoEntrada === 'string' ? correoEntrada : '')
      .trim()
      .toLowerCase()
    const clave = typeof claveEntrada === 'string' ? claveEntrada : ''

    if (correo && estaBloqueado(correo)) {
      return fail(429, { error: MENSAJE_BLOQUEO, email: correo })
    }

    if (!correo || !clave) {
      return fail(400, { error: 'Completa el correo y la contraseña.', email: correo })
    }

    const [usuario] = await baseDatos
      .select({
        id: usuarios.id,
        nombre: usuarios.nombre,
        email: usuarios.email,
        password: usuarios.password,
        rol: usuarios.rol,
        activo: usuarios.activo,
      })
      .from(usuarios)
      .where(sql`lower(${usuarios.email}) = ${correo}`)
      .limit(1)

    const claveValida = usuario ? await bcrypt.compare(clave, usuario.password) : false

    if (!usuario || !usuario.activo || !claveValida) {
      registrarIntentoFallido(correo)
      const bloqueado = estaBloqueado(correo)

      return fail(bloqueado ? 429 : 400, {
        error: bloqueado ? MENSAJE_BLOQUEO : MENSAJE_CREDENCIALES,
        email: correo,
      })
    }

    intentosFallidos.delete(correo)
    await borrarSesionesExpiradas()

    const tokenSesion = await crearSesion(usuario.id)
    const usuarioSesion: UsuarioSesion = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    }

    locals.usuario = usuarioSesion

    cookies.set(NOMBRE_COOKIE_SESION, tokenSesion, {
      httpOnly: true,
      sameSite: 'lax',
      secure: !dev,
      path: '/',
      maxAge: DURACION_SESION_SEGUNDOS,
    })

    redirect(303, '/')
  },
} satisfies Actions
