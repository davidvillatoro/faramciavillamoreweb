import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const estadoLoteEnum = pgEnum("EstadoLote", [
  "DISPONIBLE",
  "RESERVADO",
  "VENDIDO",
  "VENCIDO",
  "DAÑADO",
  "RETIRADO",
]);

export const estadoVentaEnum = pgEnum("EstadoVenta", [
  "COMPLETADA",
  "ANULADA",
  "PENDIENTE",
  "FACTURADA",
]);

export const metodoPagoEnum = pgEnum("MetodoPago", [
  "EFECTIVO",
  "TARJETA",
  "TRANSFERENCIA",
  "MIXTO",
  "CREDITO",
]);

export const rolEnum = pgEnum("Rol", ["ADMIN", "CAJERO", "FARMACEUTICO"]);

export const tipoUnidadEnum = pgEnum("TipoUnidad", [
  "UNIDAD",
  "PESO",
  "VOLUMEN",
]);

export const estadoSolicitudEnum = pgEnum("estado_solicitud", [
  "PENDIENTE",
  "ATENDIDO",
  "DESCARTADO",
]);

export const categorias = pgTable("categorias", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const clientes = pgTable("clientes", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  cedula: text("cedula"),
  telefono: text("telefono"),
  email: text("email"),
  direccion: text("direccion"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const componentes = pgTable("componentes", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const laboratorios = pgTable("laboratorios", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  pais: text("pais"),
  contacto: text("contacto"),
  telefono: text("telefono"),
  email: text("email"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const tiposPresentacion = pgTable("tipos_presentacion", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  abreviatura: text("abreviatura").notNull(),
  descripcion: text("descripcion"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const unidadesMedida = pgTable("unidades_medida", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  abreviatura: text("abreviatura").notNull(),
  tipo: tipoUnidadEnum("tipo").notNull().default("UNIDAD"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const usuarios = pgTable("usuarios", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  rol: rolEnum("rol").notNull().default("CAJERO"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const sesiones = pgTable("sesiones", {
  id: text("id").primaryKey(),
  tokenHash: text("tokenHash").notNull(),
  usuarioId: text("usuarioId")
    .notNull()
    .references(() => usuarios.id, { onUpdate: "cascade", onDelete: "cascade" }),
  expiraEn: timestamp("expiraEn").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

export const configuraciones = pgTable("configuraciones", {
  id: text("id").primaryKey(),
  clave: text("clave").notNull(),
  valor: text("valor").notNull(),
  descripcion: text("descripcion"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const configuracionFel = pgTable("configuracion_fel", {
  id: text("id").primaryKey(),
  nitEmpresa: text("nitEmpresa").notNull(),
  nombreEmpresa: text("nombreEmpresa").notNull(),
  nombreComercial: text("nombreComercial"),
  direccion: text("direccion").notNull(),
  departamento: text("departamento").notNull(),
  municipio: text("municipio").notNull(),
  certificadoPdf: text("certificadoPdf"),
  certificadoPin: text("certificadoPin"),
  pacUrl: text("pacUrl"),
  pacUsuario: text("pacUsuario"),
  pacApiKey: text("pacApiKey"),
  serieFactura: text("serieFactura"),
  rangoInicial: integer("rangoInicial"),
  rangoFinal: integer("rangoFinal"),
  ultimoNumero: integer("ultimoNumero"),
  activo: boolean("activo").notNull().default(false),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const productos = pgTable("productos", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  codigo: text("codigo"),
  requiereReceta: boolean("requiereReceta").notNull().default(false),
  controlEspecial: boolean("controlEspecial").notNull().default(false),
  esServicio: boolean("esServicio").notNull().default(false),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
  categoriaId: text("categoriaId").references(() => categorias.id, {
    onUpdate: "cascade",
    onDelete: "set null",
  }),
  laboratorioId: text("laboratorioId").references(() => laboratorios.id, {
    onUpdate: "cascade",
    onDelete: "set null",
  }),
});

export const presentacionesProducto = pgTable("presentaciones_producto", {
  id: text("id").primaryKey(),
  productoId: text("productoId")
    .notNull()
    .references(() => productos.id, { onUpdate: "cascade", onDelete: "cascade" }),
  tipoPresentacionId: text("tipoPresentacionId")
    .notNull()
    .references(() => tiposPresentacion.id, {
      onUpdate: "cascade",
      onDelete: "restrict",
    }),
  unidadMedidaId: text("unidadMedidaId")
    .notNull()
    .references(() => unidadesMedida.id, {
      onUpdate: "cascade",
      onDelete: "restrict",
    }),
  precioVenta: doublePrecision("precioVenta").notNull(),
  precioCosto: doublePrecision("precioCosto"),
  codigoBarras: text("codigoBarras"),
  margenPorcentaje: doublePrecision("margenPorcentaje"),
  stockMinimo: integer("stockMinimo").notNull().default(5),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const lotes = pgTable("lotes", {
  id: text("id").primaryKey(),
  numero: text("numero").notNull(),
  productoId: text("productoId")
    .notNull()
    .references(() => productos.id, { onUpdate: "cascade", onDelete: "restrict" }),
  fechaRecepcion: timestamp("fechaRecepcion").notNull().defaultNow(),
  fechaVencimiento: timestamp("fechaVencimiento").notNull(),
  cantidad: integer("cantidad").notNull().default(0),
  cantidadDisponible: integer("cantidadDisponible").notNull().default(0),
  precioCostoUnitario: doublePrecision("precioCostoUnitario"),
  estado: estadoLoteEnum("estado").notNull().default("DISPONIBLE"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const inventarios = pgTable("inventarios", {
  id: text("id").primaryKey(),
  presentacionId: text("presentacionId")
    .notNull()
    .references(() => presentacionesProducto.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
  loteId: text("loteId")
    .notNull()
    .references(() => lotes.id, { onUpdate: "cascade", onDelete: "restrict" }),
  cantidad: integer("cantidad").notNull().default(0),
  stockMinimo: integer("stockMinimo").notNull().default(0),
  precioCosto: doublePrecision("precioCosto"),
  ubicacion: text("ubicacion"),
  ordenFefo: integer("ordenFefo").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const ajustesInventario = pgTable("ajustes_inventario", {
  id: text("id").primaryKey(),
  inventarioId: text("inventarioId")
    .notNull()
    .references(() => inventarios.id, { onUpdate: "cascade", onDelete: "restrict" }),
  loteId: text("loteId")
    .notNull()
    .references(() => lotes.id, { onUpdate: "cascade", onDelete: "restrict" }),
  usuarioId: text("usuarioId")
    .notNull()
    .references(() => usuarios.id, { onUpdate: "cascade", onDelete: "restrict" }),
  cantidadAnterior: integer("cantidadAnterior").notNull(),
  cantidadNueva: integer("cantidadNueva").notNull(),
  motivo: text("motivo"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

export const ventas = pgTable("ventas", {
  id: text("id").primaryKey(),
  numero: integer("numero").notNull().default(
    sql`nextval('ventas_numero_seq'::regclass)`,
  ),
  fecha: timestamp("fecha").notNull().defaultNow(),
  total: doublePrecision("total").notNull(),
  subtotal: doublePrecision("subtotal").notNull(),
  descuento: doublePrecision("descuento").notNull().default(0),
  impuesto: doublePrecision("impuesto").notNull().default(0),
  metodoPago: metodoPagoEnum("metodoPago").notNull().default("EFECTIVO"),
  estado: estadoVentaEnum("estado").notNull().default("COMPLETADA"),
  notas: text("notas"),
  felUuid: text("felUuid"),
  felNumeroAutorizacion: text("felNumeroAutorizacion"),
  felFechaCertificacion: timestamp("felFechaCertificacion"),
  felEstado: text("felEstado"),
  felXml: text("felXml"),
  nitReceptor: text("nitReceptor"),
  nombreReceptor: text("nombreReceptor"),
  direccionReceptor: text("direccionReceptor"),
  efectivoRecibido: doublePrecision("efectivoRecibido"),
  cambio: doublePrecision("cambio"),
  usuarioId: text("usuarioId")
    .notNull()
    .references(() => usuarios.id, { onUpdate: "cascade", onDelete: "restrict" }),
  clienteId: text("clienteId").references(() => clientes.id, {
    onUpdate: "cascade",
    onDelete: "set null",
  }),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

export const ventaItems = pgTable("venta_items", {
  id: text("id").primaryKey(),
  cantidad: integer("cantidad").notNull(),
  precioUnit: doublePrecision("precioUnit").notNull(),
  descuento: doublePrecision("descuento").notNull().default(0),
  subtotal: doublePrecision("subtotal").notNull(),
  presentacionId: text("presentacionId")
    .notNull()
    .references(() => presentacionesProducto.id, {
      onUpdate: "cascade",
      onDelete: "restrict",
    }),
  ventaId: text("ventaId")
    .notNull()
    .references(() => ventas.id, { onUpdate: "cascade", onDelete: "cascade" }),
  loteId: text("loteId").references(() => lotes.id, {
    onUpdate: "cascade",
    onDelete: "set null",
  }),
  cantidadUnidades: integer("cantidadUnidades"),
});

export const pagos = pgTable("pagos", {
  id: text("id").primaryKey(),
  ventaId: text("ventaId")
    .notNull()
    .references(() => ventas.id, { onUpdate: "cascade", onDelete: "cascade" }),
  metodoPago: metodoPagoEnum("metodoPago").notNull(),
  monto: doublePrecision("monto").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

export const productosComponentes = pgTable("productos_componentes", {
  productoId: text("productoId")
    .notNull()
    .references(() => productos.id, { onUpdate: "cascade", onDelete: "cascade" }),
  componenteId: text("componenteId")
    .notNull()
    .references(() => componentes.id, {
      onUpdate: "cascade",
      onDelete: "cascade",
    }),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.productoId, t.componenteId] }),
]);

export const productosSolicitados = pgTable("productos_solicitados", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  cantidadClientes: integer("cantidadClientes").notNull().default(1),
  estado: estadoSolicitudEnum("estado").notNull().default("PENDIENTE"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});
