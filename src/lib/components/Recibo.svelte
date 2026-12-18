<script lang="ts">
	import { formatearTextoVisible } from '#lib/texto.js'
	import type { Recibo } from '#lib/server/recibos.js'

	let { recibo }: { recibo: Recibo } = $props()

	const venta = $derived(recibo.venta)
	const anulada = $derived(venta.estado === 'ANULADA')

	function fechaTexto(fecha: Date | string | undefined) {
		if (!fecha) return '—'
		return new Date(fecha).toLocaleString('es-GT')
	}

	function q(valor: number | undefined) {
		if (typeof valor !== 'number') return '—'
		return `Q ${valor.toFixed(2)}`
	}

	function etiquetaMetodo(metodo: string) {
		const mapa: Record<string, string> = {
			EFECTIVO: 'Efectivo',
			TARJETA: 'Tarjeta',
			TRANSFERENCIA: 'Transferencia',
			MIXTO: 'Mixto',
			CREDITO: 'Crédito',
		}
		return mapa[metodo] ?? metodo
	}

	function etiquetaEstado(estado: string) {
		const mapa: Record<string, string> = {
			COMPLETADA: 'Completada',
			ANULADA: 'Anulada',
			PENDIENTE: 'Pendiente',
			FACTURADA: 'Facturada',
		}
		return mapa[estado] ?? estado
	}

	const receptorNombre = $derived(
		formatearTextoVisible(venta.nombreReceptor ?? venta.cliente ?? '') || 'Consumidor final'
	)
	const receptorNit = $derived(venta.nitReceptor ?? 'CF')
	const hayFel = $derived(
		Boolean(venta.felUuid || venta.felNumeroAutorizacion || venta.felFechaCertificacion || venta.felEstado),
	)
</script>

<div class="recibo-imprimible mx-auto w-full max-w-[820px]">
	<div class="recibo-sheet relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-[var(--shadow-card)] print:rounded-none print:border-0 print:p-0 print:shadow-none">
		{#if anulada}
			<div class="marca-anulada pointer-events-none absolute inset-0 flex items-center justify-center">
				<span>ANULADA</span>
			</div>
		{/if}

		<header class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-4">
			<div class="flex items-start gap-3">
				<img src={recibo.emisor.logoUrl} alt="Logo VillaMore" class="h-14 w-14 rounded-lg object-contain print:h-12 print:w-12" />
				<div>
					<p class="text-lg font-bold leading-tight">{recibo.emisor.nombre}</p>
					{#if recibo.emisor.nombreComercial && recibo.emisor.nombreComercial !== recibo.emisor.nombre}
						<p class="text-sm text-slate-600">{recibo.emisor.nombreComercial}</p>
					{/if}
					{#if recibo.emisor.nit}<p class="text-xs text-slate-600">NIT: {recibo.emisor.nit}</p>{/if}
					{#if recibo.emisor.direccion}<p class="text-xs text-slate-600">{recibo.emisor.direccion}</p>{/if}
					{#if recibo.emisor.municipio || recibo.emisor.departamento}
						<p class="text-xs text-slate-600">{[recibo.emisor.municipio, recibo.emisor.departamento].filter(Boolean).join(', ')}</p>
					{/if}
					{#if recibo.emisor.serieFactura}<p class="text-xs text-slate-600">Serie: {recibo.emisor.serieFactura}</p>{/if}
				</div>
			</div>

			<div class="text-right">
				<p class="text-xs uppercase tracking-wide text-slate-500">Recibo de venta</p>
				<p class="text-2xl font-bold">#{venta.numero}</p>
				<p class="text-sm text-slate-600">{fechaTexto(venta.fecha)}</p>
				<p class="mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold {anulada ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}">
					{etiquetaEstado(venta.estado)}
				</p>
			</div>
		</header>

		<section class="mt-4 grid gap-3 text-sm sm:grid-cols-2 print:grid-cols-2">
			<div class="rounded-lg bg-slate-50 p-3 print:bg-transparent print:p-0">
				<p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Cliente / receptor</p>
				<p class="mt-1 font-medium">{receptorNombre}</p>
				<p class="text-slate-600">NIT: {receptorNit}</p>
				<p class="text-slate-600">{formatearTextoVisible(venta.direccionReceptor) || 'Sin dirección'}</p>
			</div>
			<div class="rounded-lg bg-slate-50 p-3 print:bg-transparent print:p-0">
				<p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Detalle</p>
				<p class="mt-1"><span class="text-slate-600">Atendió:</span> <span class="font-medium">{formatearTextoVisible(venta.usuario) || '—'}</span></p>
				<p><span class="text-slate-600">Método:</span> <span class="font-medium">{etiquetaMetodo(venta.metodoPago)}</span></p>
				<p><span class="text-slate-600">Correlativo:</span> <span class="font-medium">{venta.numero}</span></p>
			</div>
		</section>

		{#if hayFel}
			<section class="mt-3 rounded-lg border border-slate-200 p-3 text-xs">
				<p class="font-semibold uppercase tracking-wide text-slate-500">Datos FEL</p>
				<div class="mt-2 grid gap-1 sm:grid-cols-2 print:grid-cols-2">
					{#if venta.felUuid}<p><span class="text-slate-500">UUID:</span> <span class="break-all font-medium">{venta.felUuid}</span></p>{/if}
					{#if venta.felNumeroAutorizacion}<p><span class="text-slate-500">Autorización:</span> <span class="break-all font-medium">{venta.felNumeroAutorizacion}</span></p>{/if}
					{#if venta.felFechaCertificacion}<p><span class="text-slate-500">Certificación:</span> <span class="font-medium">{fechaTexto(venta.felFechaCertificacion)}</span></p>{/if}
					{#if venta.felEstado}<p><span class="text-slate-500">Estado FEL:</span> <span class="font-medium">{venta.felEstado}</span></p>{/if}
				</div>
			</section>
		{/if}

		<div class="mt-4 overflow-x-auto">
			<table class="w-full border-collapse text-sm">
				<thead>
					<tr class="border-b border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500">
						<th class="py-2 pr-2 font-semibold">Producto</th>
						<th class="py-2 pr-2 font-semibold text-center">Cant.</th>
						<th class="py-2 pr-2 font-semibold text-right">Precio</th>
						<th class="py-2 pr-2 font-semibold text-right">Desc.</th>
						<th class="py-2 text-right font-semibold">Subtotal</th>
					</tr>
				</thead>
				<tbody>
					{#each recibo.items as item (item.id)}
						<tr class="border-b border-slate-200 align-top">
							<td class="py-2 pr-2">
								<p class="font-medium">{formatearTextoVisible(item.producto)}</p>
								<p class="text-xs text-slate-500">
									{[formatearTextoVisible(item.presentacion), item.unidad].filter(Boolean).join(' · ')}
									{#if item.numeroLote}
										<span> · Lote: {item.numeroLote}</span>
									{:else if item.loteId}
										<span> · Lote: {item.loteId}</span>
									{/if}
									{#if item.cantidadUnidades != null}
										<span> · Unid.: {item.cantidadUnidades}</span>
									{/if}
								</p>
							</td>
							<td class="py-2 pr-2 text-center">{item.cantidad}</td>
							<td class="py-2 pr-2 text-right">{q(item.precioUnit)}</td>
							<td class="py-2 pr-2 text-right">{q(item.descuento)}</td>
							<td class="py-2 text-right font-medium">{q(item.subtotal)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="mt-4 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
			<div class="text-sm">
				<p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Pagos</p>
				{#if recibo.pagos.length > 0}
					<div class="mt-2 space-y-1">
						{#each recibo.pagos as pago (pago.id)}
							<div class="flex justify-between gap-4 border-b border-dashed border-slate-200 py-1">
								<span class="text-slate-600">{etiquetaMetodo(pago.metodoPago)}</span>
								<span class="font-medium">{q(pago.monto)}</span>
							</div>
						{/each}
					</div>
				{:else}
					<p class="mt-2 text-slate-600">{etiquetaMetodo(venta.metodoPago)}: {q(venta.total)}</p>
				{/if}
			</div>

			<div class="ml-auto w-full max-w-xs space-y-1 text-sm">
				<div class="flex justify-between"><span class="text-slate-600">Subtotal</span><span>{q(venta.subtotal)}</span></div>
				<div class="flex justify-between"><span class="text-slate-600">Descuento</span><span>{q(venta.descuento)}</span></div>
				<div class="flex justify-between"><span class="text-slate-600">Impuesto</span><span>{q(venta.impuesto)}</span></div>
				<div class="flex justify-between border-t border-slate-300 pt-2 text-base font-bold"><span>Total</span><span>{q(venta.total)}</span></div>
				<div class="flex justify-between"><span class="text-slate-600">Efectivo recibido</span><span>{q(venta.efectivoRecibido)}</span></div>
				<div class="flex justify-between"><span class="text-slate-600">Cambio</span><span>{q(venta.cambio)}</span></div>
			</div>
		</div>

		<footer class="mt-6 border-t border-slate-300 pt-3 text-center text-xs text-slate-500">
			<p>Gracias por su compra en {recibo.emisor.nombreComercial ?? recibo.emisor.nombre}.</p>
			<p class="mt-1">Este documento es un recibo interno de venta. {#if !venta.felUuid}No constituye documento tributario certificado FEL.{/if}</p>
		</footer>
	</div>
</div>

<style>
	.marca-anulada span {
		transform: rotate(-24deg);
		border: 6px solid rgba(185, 28, 28, 0.18);
		color: rgba(185, 28, 28, 0.18);
		padding: 0.5rem 2rem;
		font-size: clamp(2.5rem, 8vw, 5rem);
		font-weight: 800;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	@media print {
		:global(body) {
			background: white !important;
		}
		:global(body:has(.recibo-imprimible) aside),
		:global(body:has(.recibo-imprimible) header),
		:global(body:has(.recibo-imprimible) .no-imprimir) {
			display: none !important;
		}
		:global(body:has(.recibo-imprimible) main) {
			padding: 0 !important;
			margin: 0 !important;
			max-width: none !important;
		}
		.recibo-sheet {
			border: 0 !important;
			box-shadow: none !important;
		}
		.marca-anulada span {
			color: rgba(185, 28, 28, 0.22);
			border-color: rgba(185, 28, 28, 0.22);
		}
	}

	@page {
		margin: 10mm;
	}

	@media print and (max-width: 90mm) {
		@page {
			size: 80mm auto;
			margin: 4mm;
		}
	}
</style>
