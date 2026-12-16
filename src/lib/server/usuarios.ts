import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { and, asc, count, desc, eq, ilike, ne, or, sql } from 'drizzle-orm'
import { normalizarTexto } from '#lib/texto.js'
import { condicionBusquedaFuzzyVariasColumnas, ordenSimilitudBusqueda } from './busqueda.js'
import { sesiones, usuarios, ventas } from '../../schema.js'
import { baseDatos } from './db.js'

export type RolUsuario = (typeof usuarios.$inferSelect)['rol']

export type UsuarioSeguro = {
  id: string
  nombre: string
  email: string
  rol: RolUsuario
  activo: boolean
  createdAt: Date
  updatedAt: Date
}

export type FiltrosUsuarios = {
  busqueda?: string
  rol?: RolUsuario | 'TODOS'
  activo?: 'todos' | 'activos' | 'inactivos'
}

export type DatosCrearUsuario = {
  nombre: string
  email: string
  password: string
  rol: RolUsuario
  activo?: boolean
}

export type DatosActualizarUsuario = {
  nombre: string
  email: string
  rol: RolUsuario
  activo: boolean
}

const columnasUsuarioSeguro = {
  id: usuarios.id,
  nombre: usuarios.nombre,
  email: usuarios.email,
  rol: usuarios.rol,
  activo: usuarios.activo,
  createdAt: usuarios.createdAt,
  updatedAt: usuarios.updatedAt,
} as const

function normalizarEmail(email: string): string {
  return email.trim().toLowerCase()
}

function normalizarNombre(nombre: string): string {
  return normalizarTexto(nombre)
}

async function obtenerUsuarioPorEmail(email: string, excluirId?: string): Promise<{ id: string } | null> {
  const emailNormalizado = normalizarEmail(email)
  const condiciones = [sql`lower(${usuarios.email}) = ${emailNormalizado}`]

  if (excluirId) {
    condiciones.push(ne(usuarios.id, excluirId))
  }

  const [existente] = await baseDatos
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(and(...condiciones))
    .limit(1)

  return existente ?? null
}

export async function listarUsuarios(filtros: FiltrosUsuarios = {}): Promise<UsuarioSeguro[]> {
  const condiciones = []
  const busqueda = filtros.busqueda?.trim() ?? ''

  if (busqueda) {
    const condicionBusqueda = condicionBusquedaFuzzyVariasColumnas([usuarios.nombre, usuarios.email], busqueda)
    if (condicionBusqueda) condiciones.push(condicionBusqueda)
  }

  if (filtros.rol && filtros.rol !== 'TODOS') {
    condiciones.push(eq(usuarios.rol, filtros.rol))
  }

  if (filtros.activo === 'activos') {
    condiciones.push(eq(usuarios.activo, true))
  } else if (filtros.activo === 'inactivos') {
    condiciones.push(eq(usuarios.activo, false))
  }

  const where = condiciones.length > 0 ? and(...condiciones) : undefined
  const orden = busqueda
    ? [ordenSimilitudBusqueda(usuarios.nombre, busqueda), desc(usuarios.activo), asc(usuarios.nombre), asc(usuarios.email)]
    : [desc(usuarios.activo), asc(usuarios.nombre), asc(usuarios.email)]

  return await baseDatos
    .select(columnasUsuarioSeguro)
    .from(usuarios)
    .where(where)
    .orderBy(...orden)
}

export async function obtenerUsuario(id: string): Promise<UsuarioSeguro | null> {
  const [usuario] = await baseDatos
    .select(columnasUsuarioSeguro)
    .from(usuarios)
    .where(eq(usuarios.id, id))
    .limit(1)

  return usuario ?? null
}

export async function crearUsuario(datos: DatosCrearUsuario): Promise<UsuarioSeguro> {
  const nombre = normalizarNombre(datos.nombre)
  const email = normalizarEmail(datos.email)
  const passwordHash = await bcrypt.hash(datos.password, 10)
  const ahora = new Date()

  const [usuario] = await baseDatos
    .insert(usuarios)
    .values({
      id: randomUUID(),
      nombre,
      email,
      password: passwordHash,
      rol: datos.rol,
      activo: datos.activo ?? true,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .returning(columnasUsuarioSeguro)

  return usuario
}

export async function actualizarUsuario(
  id: string,
  datos: DatosActualizarUsuario,
): Promise<UsuarioSeguro> {
  const nombre = normalizarNombre(datos.nombre)
  const email = normalizarEmail(datos.email)

  const [usuario] = await baseDatos
    .update(usuarios)
    .set({
      nombre,
      email,
      rol: datos.rol,
      activo: datos.activo,
      updatedAt: new Date(),
    })
    .where(eq(usuarios.id, id))
    .returning(columnasUsuarioSeguro)

  if (!usuario) {
    throw new Error('El usuario no existe.')
  }

  return usuario
}

export async function cambiarRol(id: string, rol: RolUsuario): Promise<UsuarioSeguro> {
  const [usuario] = await baseDatos
    .update(usuarios)
    .set({ rol, updatedAt: new Date() })
    .where(eq(usuarios.id, id))
    .returning(columnasUsuarioSeguro)

  if (!usuario) {
    throw new Error('El usuario no existe.')
  }

  return usuario
}

export async function alternarActivo(id: string, activo: boolean): Promise<UsuarioSeguro> {
  const [usuario] = await baseDatos
    .update(usuarios)
    .set({ activo, updatedAt: new Date() })
    .where(eq(usuarios.id, id))
    .returning(columnasUsuarioSeguro)

  if (!usuario) {
    throw new Error('El usuario no existe.')
  }

  return usuario
}

export async function resetPassword(id: string, nuevaPassword: string): Promise<void> {
  const passwordHash = await bcrypt.hash(nuevaPassword, 10)

  const [usuario] = await baseDatos
    .update(usuarios)
    .set({ password: passwordHash, updatedAt: new Date() })
    .where(eq(usuarios.id, id))
    .returning({ id: usuarios.id })

  if (!usuario) {
    throw new Error('El usuario no existe.')
  }

  await borrarSesionesUsuario(id)
}

export async function borrarSesionesUsuario(usuarioId: string): Promise<void> {
  await baseDatos.delete(sesiones).where(eq(sesiones.usuarioId, usuarioId))
}

export async function contarAdminsActivos(excluirId?: string): Promise<number> {
  const condiciones = [eq(usuarios.rol, 'ADMIN'), eq(usuarios.activo, true)]

  if (excluirId) {
    condiciones.push(ne(usuarios.id, excluirId))
  }

  const [resultado] = await baseDatos
    .select({ total: count() })
    .from(usuarios)
    .where(and(...condiciones))

  return resultado?.total ?? 0
}

export async function usuarioTieneVentas(usuarioId: string): Promise<boolean> {
  const [venta] = await baseDatos
    .select({ id: ventas.id })
    .from(ventas)
    .where(eq(ventas.usuarioId, usuarioId))
    .limit(1)

  return Boolean(venta)
}

export async function emailDisponible(email: string, excluirId?: string): Promise<boolean> {
  const existente = await obtenerUsuarioPorEmail(email, excluirId)
  return !existente
}
