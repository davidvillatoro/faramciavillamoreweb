import { fail, redirect } from '@sveltejs/kit'
import { dev } from '$app/env'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import type { Actions } from './$types'
import { usuarios } from '../../schema.js'
import { baseDatos } from '#lib/server/db.js'
import {
  borrarSesionesExpiradas,
  crearSesion,
  DURACION_SESION_SEGUNDOS,
  NOMBRE_COOKIE_SESION,
  type UsuarioSesion,
} from '#lib/server/auth.js'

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

function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export const actions = {
  login: async ({ cookies, request, locals }) => {
    const formData = await request.formData()
    const emailEntrada = formData.get('email')
    const claveEntrada = formData.get('password')

    const correo = (typeof emailEntrada === 'string' ? emailEntrada : '')
      .trim()
      .toLowerCase()
    const clave = typeof claveEntrada === 'string' ? claveEntrada : ''

    if (correo && estaBloqueado(correo)) {
      return fail(429, { error: MENSAJE_BLOQUEO, email: correo })
    }

    if (!correo || !clave) {
      return fail(400, { error: 'Completa email y contraseña.', email: correo })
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

  registro: async ({ request, cookies, locals }) => {
    const formData = await request.formData()
    const nombreEntrada = formData.get('nombre')
    const emailEntrada = formData.get('email')
    const passwordEntrada = formData.get('password')
    const confirmacionEntrada = formData.get('confirmacion')

    const nombre = (typeof nombreEntrada === 'string' ? nombreEntrada : '').trim()
    const email = (typeof emailEntrada === 'string' ? emailEntrada : '').trim().toLowerCase()
    const password = typeof passwordEntrada === 'string' ? passwordEntrada : ''
    const confirmacion = typeof confirmacionEntrada === 'string' ? confirmacionEntrada : ''

    if (nombre.length < 2 || nombre.length > 150) {
      return fail(400, { error: 'El nombre debe tener entre 2 y 150 caracteres.', email })
    }

    if (!email || !emailValido(email)) {
      return fail(400, { error: 'Ingresa un correo electrónico válido.', email })
    }

    if (password.length < 8) {
      return fail(400, { error: 'La contraseña debe tener al menos 8 caracteres.', email })
    }

    if (password !== confirmacion) {
      return fail(400, { error: 'Las contraseñas no coinciden.', email })
    }

    const [existente] = await baseDatos
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(sql`lower(${usuarios.email}) = ${email}`)
      .limit(1)

    if (existente) {
      return fail(400, { error: 'El correo ya está registrado.', email })
    }

    const claveHash = await bcrypt.hash(password, 10)

    const [usuario] = await baseDatos
      .insert(usuarios)
      .values({
        id: randomUUID(),
        nombre,
        email,
        password: claveHash,
        updatedAt: new Date(),
      })
      .returning({
        id: usuarios.id,
        nombre: usuarios.nombre,
        email: usuarios.email,
        rol: usuarios.rol,
      })

    const tokenSesion = await crearSesion(usuario.id)

    locals.usuario = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
    }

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
