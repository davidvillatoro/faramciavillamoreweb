import { and, asc, eq, ilike, or, type SQL } from 'drizzle-orm'
import { condicionBusquedaFuzzyVariasColumnas, ordenSimilitudBusqueda } from './busqueda.js'
import { clientes } from '../../schema.js'
import { baseDatos } from './db.js'

export type ClientePOS = {
  id: string
  nombre: string
  cedula: string | null
  telefono: string | null
  direccion: string | null
}

export async function listarClientesActivos(busqueda = ''): Promise<ClientePOS[]> {
  const termino = busqueda.trim()
  const condiciones: SQL[] = [eq(clientes.activo, true)]

  if (termino !== '') {
    const condicionBusqueda = condicionBusquedaFuzzyVariasColumnas(
      [clientes.nombre, clientes.cedula, clientes.telefono],
      termino
    )
    if (condicionBusqueda) condiciones.push(condicionBusqueda)
  }

  const orden = termino !== ''
    ? [ordenSimilitudBusqueda(clientes.nombre, termino), asc(clientes.nombre)]
    : [asc(clientes.nombre)]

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
    .orderBy(...orden)
    .limit(50)
}
