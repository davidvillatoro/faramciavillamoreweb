import { asc, eq } from 'drizzle-orm'
import {
	clientes,
	configuracionFel,
	lotes,
	pagos,
	presentacionesProducto,
	productos,
	tiposPresentacion,
	unidadesMedida,
	usuarios,
	ventaItems,
	ventas,
} from '../../schema.js'
import { baseDatos } from './db.js'

export type Recibo = {
	emisor: {
		nombre: string
		nombreComercial?: string
		nit?: string
		direccion?: string
		municipio?: string
		departamento?: string
		serieFactura?: string
		logoUrl: string
	}
	venta: {
		id: string
		numero: number
		fecha: Date
		estado: string
		metodoPago: string
		subtotal: number
		descuento: number
		impuesto: number
		total: number
		efectivoRecibido?: number
		cambio?: number
		usuarioId: string
		usuario?: string
		cliente?: string
		nitReceptor?: string
		nombreReceptor?: string
		direccionReceptor?: string
		felUuid?: string
		felNumeroAutorizacion?: string
		felFechaCertificacion?: Date
		felEstado?: string
	}
	items: {
		id: string
		producto: string
		presentacion?: string
		unidad?: string
		cantidad: number
		precioUnit: number
		descuento: number
		subtotal: number
		loteId?: string
		numeroLote?: string
		cantidadUnidades?: number
	}[]
	pagos: { id: string; metodoPago: string; monto: number }[]
}

const EMISOR_LOCAL = {
	nombre: 'Farmacia VillaMore',
	nombreComercial: 'VillaMore',
	logoUrl: '/logo/villamore.jpeg',
} as const

function textoOpcional(valor: string | null | undefined): string | undefined {
	if (typeof valor !== 'string') return undefined
	const limpio = valor.trim()
	return limpio === '' ? undefined : limpio
}

async function obtenerEmisor(): Promise<Recibo['emisor']> {
	const [config] = await baseDatos
		.select({
			nitEmpresa: configuracionFel.nitEmpresa,
			nombreEmpresa: configuracionFel.nombreEmpresa,
			nombreComercial: configuracionFel.nombreComercial,
			direccion: configuracionFel.direccion,
			municipio: configuracionFel.municipio,
			departamento: configuracionFel.departamento,
			serieFactura: configuracionFel.serieFactura,
			activo: configuracionFel.activo,
		})
		.from(configuracionFel)
		.where(eq(configuracionFel.activo, true))
		.limit(1)

	if (!config) {
		return { ...EMISOR_LOCAL }
	}

	return {
		nombre: textoOpcional(config.nombreEmpresa) ?? EMISOR_LOCAL.nombre,
		nombreComercial: textoOpcional(config.nombreComercial) ?? EMISOR_LOCAL.nombreComercial,
		nit: textoOpcional(config.nitEmpresa),
		direccion: textoOpcional(config.direccion),
		municipio: textoOpcional(config.municipio),
		departamento: textoOpcional(config.departamento),
		serieFactura: textoOpcional(config.serieFactura),
		logoUrl: EMISOR_LOCAL.logoUrl,
	}
}

export async function obtenerRecibo(ventaId: string): Promise<Recibo> {
	if (typeof ventaId !== 'string' || ventaId.trim() === '') {
		throw new Error('La venta es obligatoria.')
	}

	const [venta] = await baseDatos
		.select({
			id: ventas.id,
			numero: ventas.numero,
			fecha: ventas.fecha,
			estado: ventas.estado,
			metodoPago: ventas.metodoPago,
			subtotal: ventas.subtotal,
			descuento: ventas.descuento,
			impuesto: ventas.impuesto,
			total: ventas.total,
			efectivoRecibido: ventas.efectivoRecibido,
			cambio: ventas.cambio,
			usuarioId: ventas.usuarioId,
			usuario: usuarios.nombre,
			cliente: clientes.nombre,
			nitReceptor: ventas.nitReceptor,
			nombreReceptor: ventas.nombreReceptor,
			direccionReceptor: ventas.direccionReceptor,
			felUuid: ventas.felUuid,
			felNumeroAutorizacion: ventas.felNumeroAutorizacion,
			felFechaCertificacion: ventas.felFechaCertificacion,
			felEstado: ventas.felEstado,
		})
		.from(ventas)
		.innerJoin(usuarios, eq(usuarios.id, ventas.usuarioId))
		.leftJoin(clientes, eq(clientes.id, ventas.clienteId))
		.where(eq(ventas.id, ventaId))
		.limit(1)

	if (!venta) {
		throw new Error('La venta no existe.')
	}

	const [items, pagosVenta, emisor] = await Promise.all([
		baseDatos
			.select({
				id: ventaItems.id,
				producto: productos.nombre,
				presentacion: tiposPresentacion.nombre,
				unidad: unidadesMedida.abreviatura,
				cantidad: ventaItems.cantidad,
				precioUnit: ventaItems.precioUnit,
				descuento: ventaItems.descuento,
				subtotal: ventaItems.subtotal,
				loteId: ventaItems.loteId,
				numeroLote: lotes.numero,
				cantidadUnidades: ventaItems.cantidadUnidades,
			})
			.from(ventaItems)
			.innerJoin(presentacionesProducto, eq(presentacionesProducto.id, ventaItems.presentacionId))
			.innerJoin(productos, eq(productos.id, presentacionesProducto.productoId))
			.innerJoin(tiposPresentacion, eq(tiposPresentacion.id, presentacionesProducto.tipoPresentacionId))
			.innerJoin(unidadesMedida, eq(unidadesMedida.id, presentacionesProducto.unidadMedidaId))
			.leftJoin(lotes, eq(lotes.id, ventaItems.loteId))
			.where(eq(ventaItems.ventaId, ventaId))
			.orderBy(asc(productos.nombre), asc(ventaItems.id)),
		baseDatos
			.select({ id: pagos.id, metodoPago: pagos.metodoPago, monto: pagos.monto })
			.from(pagos)
			.where(eq(pagos.ventaId, ventaId))
			.orderBy(asc(pagos.createdAt), asc(pagos.id)),
		obtenerEmisor(),
	])

	return {
		emisor,
		venta: {
			id: venta.id,
			numero: venta.numero,
			fecha: venta.fecha,
			estado: venta.estado,
			metodoPago: venta.metodoPago,
			subtotal: venta.subtotal,
			descuento: venta.descuento,
			impuesto: venta.impuesto,
			total: venta.total,
			efectivoRecibido: venta.efectivoRecibido ?? undefined,
			cambio: venta.cambio ?? undefined,
			usuarioId: venta.usuarioId,
			usuario: textoOpcional(venta.usuario),
			cliente: textoOpcional(venta.cliente),
			nitReceptor: textoOpcional(venta.nitReceptor),
			nombreReceptor: textoOpcional(venta.nombreReceptor),
			direccionReceptor: textoOpcional(venta.direccionReceptor),
			felUuid: textoOpcional(venta.felUuid),
			felNumeroAutorizacion: textoOpcional(venta.felNumeroAutorizacion),
			felFechaCertificacion: venta.felFechaCertificacion ?? undefined,
			felEstado: textoOpcional(venta.felEstado),
		},
		items: items.map((item) => ({
			id: item.id,
			producto: item.producto,
			presentacion: textoOpcional(item.presentacion),
			unidad: textoOpcional(item.unidad),
			cantidad: item.cantidad,
			precioUnit: item.precioUnit,
			descuento: item.descuento,
			subtotal: item.subtotal,
			loteId: item.loteId ?? undefined,
			numeroLote: textoOpcional(item.numeroLote),
			cantidadUnidades: item.cantidadUnidades ?? undefined,
		})),
		pagos: pagosVenta.map((pago) => ({
			id: pago.id,
			metodoPago: pago.metodoPago,
			monto: pago.monto,
		})),
	}
}

