import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { and, eq, gt, lt } from 'drizzle-orm'
import { sesiones, usuarios } from '../../schema.js'
import { baseDatos } from './db.js'

export const NOMBRE_COOKIE_SESION = 'villamore_sesion'
export const DURACION_SESION_SEGUNDOS = 8 * 60 * 60

const DURACION_SESION_MS = DURACION_SESION_SEGUNDOS * 1000

export type UsuarioSesion = NonNullable<App.Locals['usuario']>

export function hashTokenSesion(tokenSesion: string): string {
  return createHash('sha256').update(tokenSesion).digest('hex')
}

export async function crearSesion(usuarioId: string): Promise<string> {
  const tokenSesion = randomBytes(32).toString('base64url')

  await baseDatos.insert(sesiones).values({
    id: randomUUID(),
    tokenHash: hashTokenSesion(tokenSesion),
    usuarioId,
    expiraEn: new Date(Date.now() + DURACION_SESION_MS),
  })

  return tokenSesion
}

export async function borrarSesionesExpiradas(): Promise<void> {
  await baseDatos.delete(sesiones).where(lt(sesiones.expiraEn, new Date()))
}

export async function validarSesion(
  tokenSesion: string | undefined,
): Promise<UsuarioSesion | null> {
  if (!tokenSesion) return null

  const [resultado] = await baseDatos
    .select({
      id: usuarios.id,
      nombre: usuarios.nombre,
      email: usuarios.email,
      rol: usuarios.rol,
    })
    .from(sesiones)
    .innerJoin(usuarios, eq(usuarios.id, sesiones.usuarioId))
    .where(
      and(
        eq(sesiones.tokenHash, hashTokenSesion(tokenSesion)),
        gt(sesiones.expiraEn, new Date()),
        eq(usuarios.activo, true),
      ),
    )
    .limit(1)

  return resultado ?? null
}

export async function cerrarSesion(tokenSesion: string | undefined): Promise<void> {
  if (!tokenSesion) return

  await baseDatos.delete(sesiones).where(eq(sesiones.tokenHash, hashTokenSesion(tokenSesion)))
}
