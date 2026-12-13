import { env } from '$env/dynamic/private'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as esquema from '../../schema.js'

const urlBaseDatos = env.DATABASE_URL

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
