import { redirect } from '@sveltejs/kit'
import type { Handle } from '@sveltejs/kit/hooks'
import { NOMBRE_COOKIE_SESION, validarSesion } from '#lib/server/auth.js'

const RUTAS_PUBLICAS = new Set(['/login'])

export const handle: Handle = async ({ event, resolve }) => {
  const tokenSesion = event.cookies.get(NOMBRE_COOKIE_SESION)

  event.locals.usuario = await validarSesion(tokenSesion)

  if (!event.locals.usuario && !RUTAS_PUBLICAS.has(event.route.id ?? '')) {
    redirect(303, '/login')
  }

  return resolve(event)
}
