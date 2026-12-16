import type { Handle } from '@sveltejs/kit/hooks'
import { NOMBRE_COOKIE_SESION, validarSesion } from '#lib/server/auth.js'

const RUTAS_PUBLICAS = new Set(['/login'])

export const handle: Handle = async ({ event, resolve }) => {
  const tokenSesion = event.cookies.get(NOMBRE_COOKIE_SESION)

  event.locals.usuario = await validarSesion(tokenSesion)

  const esRutaLogin = event.route.id === '/login'
  const esRutaPrivada = !RUTAS_PUBLICAS.has(event.route.id ?? '')

  if (!event.locals.usuario && esRutaPrivada) {
    return new Response(null, {
      status: 303,
      headers: {
        location: '/login',
        'Cache-Control': 'no-store'
      }
    })
  }

  const respuesta = await resolve(event)

  if (esRutaLogin || esRutaPrivada) {
    respuesta.headers.set('Cache-Control', 'no-store')
  }

  return respuesta
}
