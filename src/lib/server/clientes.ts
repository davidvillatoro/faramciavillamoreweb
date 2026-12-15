import { and, asc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { clientes } from '../../schema.js'
import { baseDatos } from './db.js'

export type ClientePOS = {
  id: string
  nombre: string
  cedula: string | null
  telefono: string | null
  direccion: string | null
}

function escaparPatronBusqueda(termino: string): string {
  return `%${termino.replace(/[\\%_]/g, (caracter) => `\\${caracter}`)}%`
}

export async function listarClientesActivos(busqueda = ''): Promise<ClientePOS[]> {
  const termino = busqueda.trim()
  const condiciones: SQL[] = [eq(clientes.activo, true)]

  if (termino !== '') {
    const patron = escaparPatronBusqueda(termino)
    condiciones.push(
      or(
        ilike(clientes.nombre, patron),
        ilike(clientes.cedula, patron),
        ilike(clientes.telefono, patron),
      )!,
    )
  }

  return baseDatos
    .select({
      id: clientes.id,
      nombre: clientes.nombre,
      cedula: clientes.cedula,
      telefono: clientes.telefono,
      direccion: clientes.direccion,
    })
    .from(clientes)
    .where(and(...condiciones))
    .orderBy(asc(clientes.nombre))
    .limit(50)
}
