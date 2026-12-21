import { and, asc, eq, gt, gte, inArray, lt, lte, ne } from 'drizzle-orm'
import { lotes, productos } from '../../schema.js'
import { calcularStockPorPresentacion } from './inventario.js'
import { baseDatos } from './db.js'

export type TipoAlerta =
  | 'stockAgotado'
  | 'stockBajo'
  | 'proximoVencer'
  | 'vencido'
  | 'danoRetiro'

export type NivelAlerta = 'advertencia' | 'critico'

export type Alerta = {
  id: string
  tipo: TipoAlerta
  nivel: NivelAlerta
  titulo: string
  detalle: string
  productoId: string
  presentacionId: string | null
  loteId: string | null
  numeroLote: string | null
  fechaVencimiento: Date | null
  cantidad: number
  stockMinimo: number
}

export type ResumenAlertas = {
  stockAgotados: Alerta[]
  stockBajo: Alerta[]
  proximasAVencer: Alerta[]
  vencidos: Alerta[]
  danadosRetirados: Alerta[]
  total: number
}

const MILISEGUNDOS_POR_DIA = 86_400_000
const DIAS_PARA_ALERTA = 30

type FilaLote = {
  id: string
  numero: string
  productoId: string
  nombreProducto: string
  fechaVencimiento: Date
  cantidadDisponible: number
}

function alertaDeLote(
  fila: FilaLote,
  tipo: TipoAlerta,
  nivel: NivelAlerta,
  detalle: string,
): Alerta {
  return {
    id: `${tipo}-${fila.id}`,
    tipo,
    nivel,
    titulo: `${fila.numero} · ${fila.nombreProducto}`,
    detalle,
    productoId: fila.productoId,
    presentacionId: null,
    loteId: fila.id,
    numeroLote: fila.numero,
    fechaVencimiento: fila.fechaVencimiento,
    cantidad: fila.cantidadDisponible,
    stockMinimo: 0,
  }
}

export async function listarAlertas(): Promise<ResumenAlertas> {
  const ahora = new Date()
  const limite = new Date(ahora.getTime() + DIAS_PARA_ALERTA * MILISEGUNDOS_POR_DIA)

  const seleccion = {
    id: lotes.id,
    numero: lotes.numero,
    productoId: lotes.productoId,
    nombreProducto: productos.nombre,
    fechaVencimiento: lotes.fechaVencimiento,
    cantidadDisponible: lotes.cantidadDisponible,
  }

  const [stock, proximos, filasVencidas, danados] = await Promise.all([
    calcularStockPorPresentacion({}),
    baseDatos
      .select(seleccion)
      .from(lotes)
      .innerJoin(productos, eq(productos.id, lotes.productoId))
      .where(
        and(
          eq(lotes.activo, true),
          eq(lotes.estado, 'DISPONIBLE'),
          gt(lotes.cantidadDisponible, 0),
          gte(lotes.fechaVencimiento, ahora),
          lte(lotes.fechaVencimiento, limite),
        ),
      )
      .orderBy(asc(lotes.fechaVencimiento)),
    baseDatos
      .select(seleccion)
      .from(lotes)
      .innerJoin(productos, eq(productos.id, lotes.productoId))
      .where(
        and(
          eq(lotes.activo, true),
          ne(lotes.estado, 'RETIRADO'),
          gt(lotes.cantidadDisponible, 0),
          lt(lotes.fechaVencimiento, ahora),
        ),
      )
      .orderBy(asc(lotes.fechaVencimiento)),
    baseDatos
      .select(seleccion)
      .from(lotes)
      .innerJoin(productos, eq(productos.id, lotes.productoId))
      .where(
        and(
          eq(lotes.activo, true),
          inArray(lotes.estado, ['DAÑADO', 'RETIRADO']),
        ),
      )
      .orderBy(asc(lotes.fechaVencimiento)),
  ])

  const stockAgotados: Alerta[] = stock
    .filter((fila) => fila.disponible <= 0)
    .map((fila) => ({
      id: `stockAgotado-${fila.presentacionId}`,
      tipo: 'stockAgotado',
      nivel: 'critico',
      titulo: `${fila.nombreProducto} · ${fila.nombreTipoPresentacion}`,
      detalle: `Sin existencias / mínimo ${fila.stockMinimo}`,
      productoId: fila.productoId,
      presentacionId: fila.presentacionId,
      loteId: null,
      numeroLote: null,
      fechaVencimiento: null,
      cantidad: fila.disponible,
      stockMinimo: fila.stockMinimo,
    }))

  const stockBajo: Alerta[] = stock
    .filter((fila) => fila.disponible > 0 && fila.disponible <= fila.stockMinimo)
    .map((fila) => ({
      id: `stockBajo-${fila.presentacionId}`,
      tipo: 'stockBajo',
      nivel: 'advertencia',
      titulo: `${fila.nombreProducto} · ${fila.nombreTipoPresentacion}`,
      detalle: `${fila.disponible} disponibles / mínimo ${fila.stockMinimo}`,
      productoId: fila.productoId,
      presentacionId: fila.presentacionId,
      loteId: null,
      numeroLote: null,
      fechaVencimiento: null,
      cantidad: fila.disponible,
      stockMinimo: fila.stockMinimo,
    }))

  const proximasAVencer: Alerta[] = proximos.map((fila) =>
    alertaDeLote(fila, 'proximoVencer', 'advertencia', `${fila.cantidadDisponible} unidades disponibles`),
  )

  const vencidos: Alerta[] = filasVencidas.map((fila) =>
    alertaDeLote(fila, 'vencido', 'critico', `${fila.cantidadDisponible} unidades con vencimiento superado`),
  )

  const danadosRetirados: Alerta[] = danados.map((fila) =>
    alertaDeLote(fila, 'danoRetiro', 'advertencia', 'Lote dañado o retirado'),
  )

  return {
    stockAgotados,
    stockBajo,
    proximasAVencer,
    vencidos,
    danadosRetirados,
    total:
      stockAgotados.length +
      stockBajo.length +
      proximasAVencer.length +
      vencidos.length +
      danadosRetirados.length,
  }
}
