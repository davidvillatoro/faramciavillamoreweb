import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ url }) => {
  const parametros = url.searchParams.toString()
  redirect(303, `/catalogos/categorias${parametros ? `?${parametros}` : ''}`)
}
