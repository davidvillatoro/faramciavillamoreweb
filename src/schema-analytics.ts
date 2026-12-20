import {
  boolean,
  date,
  doublePrecision,
  integer,
  pgSchema,
  primaryKey,
  index,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Esquema aislado SPEC 16: todo lo nuevo de analítica vive aquí.
// Sin claves foráneas hacia public.*; la integridad la valida el servicio.
export const analytics = pgSchema("analytics");

export const estadoEjecucion = analytics.enum("estado_ejecucion", [
  "EN_CURSO",
  "EXITO",
  "ERROR",
]);

// Historial diario consolidado por presentación (1 fila por presentación × día).
export const salesHistoryDaily = analytics.table(
  "sales_history_daily",
  {
    presentacionId: text("presentacionId").notNull(),
    fecha: date("fecha").notNull(),
    unidades: integer("unidades").notNull().default(0),
    transacciones: integer("transacciones").notNull().default(0),
    ingresos: doublePrecision("ingresos").notNull().default(0),
    actualizadoEn: timestamp("actualizadoEn").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.presentacionId, t.fecha] }),
    index("idx_sales_history_fecha").on(t.fecha),
  ],
);

// Pronósticos por presentación y horizonte (PK compuesta = idempotencia).
export const demandForecasts = analytics.table(
  "demand_forecasts",
  {
    presentacionId: text("presentacionId").notNull(),
    horizonteDias: integer("horizonteDias").notNull(), // 7 | 14 | 30
    pronosticoDiario: doublePrecision("pronosticoDiario").notNull().default(0),
    pronosticoTotal: doublePrecision("pronosticoTotal").notNull().default(0),
    mediaDiaria: doublePrecision("mediaDiaria").notNull().default(0),
    desviacionEstandar: doublePrecision("desviacionEstandar").notNull().default(0),
    ventanaDias: integer("ventanaDias").notNull().default(30),
    metodo: text("metodo").notNull().default("WMA_LINEAL"),
    calculadoEn: timestamp("calculadoEn").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.presentacionId, t.horizonteDias] })],
);

// Recomendaciones de reorden (1 fila por presentación).
export const reorderRecommendations = analytics.table(
  "reorder_recommendations",
  {
    presentacionId: text("presentacionId").notNull().primaryKey(),
    demandaDiariaMedia: doublePrecision("demandaDiariaMedia").notNull().default(0),
    desviacionEstandar: doublePrecision("desviacionEstandar").notNull().default(0),
    stockSeguridad: doublePrecision("stockSeguridad").notNull().default(0),
    leadTimeDias: integer("leadTimeDias").notNull().default(7),
    puntoReorden: doublePrecision("puntoReorden").notNull().default(0),
    stockActual: integer("stockActual").notNull().default(0),
    cantidadSugerida: integer("cantidadSugerida").notNull().default(0),
    requiereReorden: boolean("requiereReorden").notNull().default(false),
    diasParaVencer: integer("diasParaVencer"), // null = sin lote por vencer
    faltante: boolean("faltante").notNull().default(false),
    calculadoEn: timestamp("calculadoEn").notNull().defaultNow(),
  },
  (t) => [index("idx_reorden_requiere").on(t.requiereReorden)],
);

// Bitácora de ejecuciones del ETL.
export const etlRuns = analytics.table(
  "etl_runs",
  {
    id: text("id").primaryKey(),
    tipo: text("tipo").notNull().default("COMPLETO"),
    estado: estadoEjecucion("estado").notNull().default("EN_CURSO"),
    inicioEn: timestamp("inicioEn").notNull().defaultNow(),
    finEn: timestamp("finEn"),
    filasProcesadas: integer("filasProcesadas").notNull().default(0),
    mensaje: text("mensaje"),
  },
);
