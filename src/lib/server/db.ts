import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { env } from '$env/dynamic/private'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as esquema from '../../schema.js'

// En esta máquina, las sesiones de terminal ya abiertas pueden heredar una
// DATABASE_URL antigua (red local) que en $env/dynamic/private tiene
// prioridad sobre el .env. Como el proyecto corre en localhost y su .env
// está versionado, se prefiere el valor del archivo .env cuando existe.
function leerUrlBaseDatosDesdeEnv(): string | undefined {
  try {
    const contenido = readFileSync(join(process.cwd(), '.env'), 'utf8')

    for (const linea of contenido.split(/\r?\n/)) {
      const lineaLimpia = linea.trim()
      if (!lineaLimpia.startsWith('DATABASE_URL=')) continue

      const valor = lineaLimpia
        .slice('DATABASE_URL='.length)
        .trim()
        .replace(/^"(.*)"$/, '$1')

      return valor || undefined
    }
  } catch {
    return undefined
  }

  return undefined
}

const urlBaseDatos = leerUrlBaseDatosDesdeEnv() ?? env.DATABASE_URL

if (!urlBaseDatos) {
  throw new Error('DATABASE_URL no está definida')
}

const conexiones = new Pool({
  connectionString: urlBaseDatos,
})

export const baseDatos = drizzle({
  client: conexiones,
  schema: esquema,
})
