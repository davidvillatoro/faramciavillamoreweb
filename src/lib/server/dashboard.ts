import { and, count, desc, eq, gte, lt, sql } from 'drizzle-orm'
import { inventarios, productos, usuarios, ventas } from '../../schema.js'
import type { UsuarioSesion } from './auth.js'
import { baseDatos } from './db.js'

export type MetricasDashboardAdmin = {
  productosTotales: number
  ventasMes: number
  alertasStock: number
}

export type MetricasDashboardInventario = {
  productosTotales: number
  alertasStock: number
}

export type ActividadReciente = {
  id: string
  titulo: string
  descripcion: string
  fecha: Date
  monto: number
}

export type DashboardAdmin = {
  esAdmin: true
  metricas: MetricasDashboardAdmin
  actividadReciente: ActividadReciente[]
}

export type DashboardNoAdmin = {
  esAdmin: false
  metricas: MetricasDashboardInventario
}

export type Dashboard = DashboardAdmin | DashboardNoAdmin

function consultarProductosTotales() {
  return baseDatos.select({ total: count() }).from(productos)
}

function consultarAlertasStock() {
  return baseDatos
    .select({ total: count() })
    .from(inventarios)
    .where(
      and(
        eq(inventarios.activo, true),
        sql`${inventarios.cantidad} <= ${inventarios.stockMinimo}`,
      ),
    )
}

export async function obtenerDashboard(usuario: UsuarioSesion): Promise<Dashboard> {
  if (usuario.rol !== 'ADMIN') {
    const [productosTotalesResultado, alertasStockResultado] = await Promise.all([
      consultarProductosTotales(),
      consultarAlertasStock(),
    ])

    return {
      esAdmin: false,
      metricas: {
        productosTotales: productosTotalesResultado[0]?.total ?? 0,
        alertasStock: alertasStockResultado[0]?.total ?? 0,
      },
    }
  }

  const ahora = new Date()
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1)
  const inicioMesSiguiente = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 1)

  const [productosTotalesResultado, ventasMesResultado, alertasStockResultado, ventasRecientes] =
    await Promise.all([
      consultarProductosTotales(),
      baseDatos
        .select({
          total: sql<number>`coalesce(sum(${ventas.total}), 0)`.mapWith(Number),
        })
        .from(ventas)
        .where(
          and(
            gte(ventas.fecha, inicioMes),
            lt(ventas.fecha, inicioMesSiguiente),
            sql`${ventas.estado} <> 'ANULADA'`,
          ),
        ),
      consultarAlertasStock(),
      baseDatos
        .select({
          id: ventas.id,
          numero: ventas.numero,
          total: ventas.total,
          fecha: ventas.fecha,
          estado: ventas.estado,
          usuarioNombre: usuarios.nombre,
        })
        .from(ventas)
        .innerJoin(usuarios, eq(ventas.usuarioId, usuarios.id))
        .orderBy(desc(ventas.fecha))
        .limit(8),
    ])

  return {
    esAdmin: true,
    metricas: {
      productosTotales: productosTotalesResultado[0]?.total ?? 0,
      ventasMes: ventasMesResultado[0]?.total ?? 0,
      alertasStock: alertasStockResultado[0]?.total ?? 0,
    },
    actividadReciente: ventasRecientes.map((venta) => ({
      id: venta.id,
      titulo: `Venta #${venta.numero}`,
      descripcion: `${venta.usuarioNombre} · ${venta.estado}`,
      fecha: venta.fecha,
      monto: venta.total,
    })),
  }
}
