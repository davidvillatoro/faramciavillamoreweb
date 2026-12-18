import { redirect } from '@sveltejs/kit'
import { dev } from '$app/env'
import type { Actions, PageServerLoad } from './$types'
import { cerrarSesion, NOMBRE_COOKIE_SESION } from '#lib/server/auth.js'
import { obtenerDashboard } from '#lib/server/dashboard.js'
import { requerirSesion } from '#lib/server/permisos.js'

export const load: PageServerLoad = async ({ locals }) => {
  const usuario = requerirSesion(locals.usuario)
  return await obtenerDashboard(usuario)
}

export const actions = {
  logout: async ({ cookies, locals }) => {
    const tokenSesion = cookies.get(NOMBRE_COOKIE_SESION)

    await cerrarSesion(tokenSesion)

    cookies.delete(NOMBRE_COOKIE_SESION, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: !dev,
    })

    locals.usuario = null

    redirect(303, '/login')
  },
} satisfies Actions
