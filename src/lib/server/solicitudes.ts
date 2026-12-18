import { randomUUID } from 'node:crypto'
import { and, desc, eq, sql, type SQL } from 'drizzle-orm'
import { normalizarTexto } from '#lib/texto.js'
import { condicionBusquedaFuzzy, normalizarTerminoBusqueda, ordenSimilitudBusqueda } from './busqueda.js'
import { baseDatos } from './db.js'
import { productosSolicitados } from '../../schema.js'

export type EstadoSolicitud = 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO'

export type SolicitudProducto = typeof productosSolicitados.$inferSelect

export type OpcionesListadoSolicitudes = {
  busqueda?: string
  estado?: EstadoSolicitud | null
}

export async function listarSolicitudes(
  opciones: OpcionesListadoSolicitudes = {},
): Promise<SolicitudProducto[]> {
  const busqueda = opciones.busqueda?.trim() ?? ''
  const condiciones: SQL[] = []

  if (opciones.estado) {
    condiciones.push(eq(productosSolicitados.estado, opciones.estado))
  }

  if (busqueda !== '') {
    const condicionBusqueda = condicionBusquedaFuzzy(productosSolicitados.nombre, busqueda)
    if (condicionBusqueda) {
      condiciones.push(condicionBusqueda)
    }
  }

  const consulta = baseDatos
    .select()
    .from(productosSolicitados)
    .where(condiciones.length > 0 ? and(...condiciones) : undefined)

  const terminoOrden = normalizarTerminoBusqueda(busqueda)
  if (terminoOrden !== '') {
    return consulta.orderBy(
      desc(productosSolicitados.cantidadClientes),
      ordenSimilitudBusqueda(productosSolicitados.nombre, busqueda),
      desc(productosSolicitados.updatedAt),
    )
  }

  return consulta.orderBy(
    desc(productosSolicitados.cantidadClientes),
    desc(productosSolicitados.updatedAt),
  )
}

export async function registrarSolicitud(nombreEntrada: string): Promise<SolicitudProducto> {
  const nombre = normalizarTexto(nombreEntrada)

  if (nombre === '' || nombre.length < 2) {
    throw new Error('El nombre debe tener al menos 2 caracteres.')
  }

  if (nombre.length > 150) {
    throw new Error('El nombre debe tener máximo 150 caracteres.')
  }

  const ahora = new Date()
  const id = randomUUID()

  const [fila] = await baseDatos
    .insert(productosSolicitados)
    .values({
      id,
      nombre,
      cantidadClientes: 1,
      estado: 'PENDIENTE',
      createdAt: ahora,
      updatedAt: ahora,
    })
    .onConflictDoUpdate({
      target: productosSolicitados.nombre,
      set: {
        cantidadClientes: sql`${productosSolicitados.cantidadClientes} + 1`,
        updatedAt: ahora,
      },
    })
    .returning()

  if (!fila) {
    throw new Error('No se pudo registrar la solicitud.')
  }

  return fila
}

export async function cambiarEstadoSolicitud(
  id: string,
  estado: EstadoSolicitud,
): Promise<SolicitudProducto> {
  const [fila] = await baseDatos
    .update(productosSolicitados)
    .set({ estado, updatedAt: new Date() })
    .where(eq(productosSolicitados.id, id))
    .returning()

  if (!fila) {
    throw new Error('La solicitud no existe.')
  }

  return fila
}

export async function editarNombreSolicitud(
  id: string,
  nombreEntrada: string,
): Promise<SolicitudProducto> {
  const nombre = normalizarTexto(nombreEntrada)

  if (nombre === '' || nombre.length < 2) {
    throw new Error('El nombre debe tener al menos 2 caracteres.')
  }

  if (nombre.length > 150) {
    throw new Error('El nombre debe tener máximo 150 caracteres.')
  }

  const [existente] = await baseDatos
    .select({ id: productosSolicitados.id })
    .from(productosSolicitados)
    .where(eq(productosSolicitados.nombre, nombre))
    .limit(1)

  if (existente && existente.id !== id) {
    throw new Error('Ya existe una solicitud con ese nombre.')
  }

  const [fila] = await baseDatos
    .update(productosSolicitados)
    .set({ nombre, updatedAt: new Date() })
    .where(eq(productosSolicitados.id, id))
    .returning()

  if (!fila) {
    throw new Error('La solicitud no existe.')
  }

  return fila
}

export async function eliminarSolicitud(id: string): Promise<void> {
  const [fila] = await baseDatos
    .delete(productosSolicitados)
    .where(eq(productosSolicitados.id, id))
    .returning({ id: productosSolicitados.id })

  if (!fila) {
    throw new Error('La solicitud no existe.')
  }
}
