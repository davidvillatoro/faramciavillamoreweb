import { and, count, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { productos, usuarios, ventas } from '../../schema.js';
import type { UsuarioSesion } from './auth.js';
import { listarAlertas, type Alerta } from './alertas.js';
import { baseDatos } from './db.js';

export type MetricasDashboardAdmin = {
  productosTotales: number;
  ventasMes: number;
  ventasHoy: number;
  alertasStock: number;
  alertasAgotados: number;
  productosPorVencer: number;
};

export type MetricasDashboardInventario = {
  productosTotales: number;
  alertasStock: number;
  alertasAgotados: number;
};

export type ActividadReciente = {
  id: string;
  titulo: string;
  descripcion: string;
  fecha: Date;
  monto: number;
  estado: string;
};

export type AlertasDashboard = {
  alertasRecientes: Alerta[];
  totalVencidos: number;
};

export type DashboardAdmin = {
  esAdmin: true;
  metricas: MetricasDashboardAdmin;
  actividadReciente: ActividadReciente[];
} & AlertasDashboard;

export type DashboardNoAdmin = {
  esAdmin: false;
  metricas: MetricasDashboardInventario;
} & AlertasDashboard;

export type Dashboard = DashboardAdmin | DashboardNoAdmin;

function consultarProductosTotales() {
  return baseDatos.select({ total: count() }).from(productos);
}

function consultarVentasEnRango(desde: Date, hasta: Date) {
  return baseDatos
    .select({
      total: sql<number>`coalesce(sum(${ventas.total}), 0)`.mapWith(Number),
    })
    .from(ventas)
    .where(
      and(
        gte(ventas.fecha, desde),
        lt(ventas.fecha, hasta),
        sql`${ventas.estado} <> 'ANULADA'`,
      ),
    );
}

function resumirAlertas(alertas: Awaited<ReturnType<typeof listarAlertas>>): AlertasDashboard {
  const prioridad: Record<Alerta['tipo'], number> = {
    vencido: 0,
    stockAgotado: 1,
    stockBajo: 2,
    proximoVencer: 3,
    danoRetiro: 4,
  };

  const alertasRecientes = [
    ...alertas.vencidos,
    ...alertas.stockAgotados,
    ...alertas.stockBajo,
    ...alertas.proximasAVencer,
    ...alertas.danadosRetirados,
  ]
    .sort((a, b) => prioridad[a.tipo] - prioridad[b.tipo])
    .slice(0, 6);

  return {
    alertasRecientes,
    totalVencidos: alertas.vencidos.length,
  };
}

export async function obtenerDashboard(usuario: UsuarioSesion): Promise<Dashboard> {
  if (usuario.rol !== 'ADMIN') {
    const [productosTotalesResultado, alertas] = await Promise.all([
      consultarProductosTotales(),
      listarAlertas(),
    ]);

    return {
      esAdmin: false,
      metricas: {
        productosTotales: productosTotalesResultado[0]?.total ?? 0,
        alertasStock: alertas.stockBajo.length,
        alertasAgotados: alertas.stockAgotados.length,
      },
      ...resumirAlertas(alertas),
    };
  }

  const ahora = new Date();
  const inicioDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const inicioDiaSiguiente = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const inicioMesSiguiente = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 1);

  const [
    productosTotalesResultado,
    ventasMesResultado,
    ventasHoyResultado,
    ventasRecientes,
    alertas,
  ] = await Promise.all([
    consultarProductosTotales(),
    consultarVentasEnRango(inicioMes, inicioMesSiguiente),
    consultarVentasEnRango(inicioDia, inicioDiaSiguiente),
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
    listarAlertas(),
  ]);

  return {
    esAdmin: true,
    metricas: {
      productosTotales: productosTotalesResultado[0]?.total ?? 0,
      ventasMes: ventasMesResultado[0]?.total ?? 0,
      ventasHoy: ventasHoyResultado[0]?.total ?? 0,
      alertasStock: alertas.stockBajo.length,
      alertasAgotados: alertas.stockAgotados.length,
      productosPorVencer: alertas.proximasAVencer.length,
    },
    actividadReciente: ventasRecientes.map((venta) => ({
      id: venta.id,
      titulo: `Venta #${venta.numero}`,
      descripcion: venta.usuarioNombre,
      fecha: venta.fecha,
      monto: venta.total,
      estado: venta.estado,
    })),
    ...resumirAlertas(alertas),
  };
}
