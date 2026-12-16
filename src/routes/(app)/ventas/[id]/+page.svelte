<script lang="ts">
	import { formatearTextoVisible } from '#lib/texto.js'
	import { enhance } from '$app/forms'
	import ArrowLeft from 'lucide-svelte/icons/arrow-left'
	import Ban from 'lucide-svelte/icons/ban'
	import Printer from 'lucide-svelte/icons/printer'
	import ReceiptText from 'lucide-svelte/icons/receipt-text'
	import ShieldAlert from 'lucide-svelte/icons/shield-alert'
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
	import type { ActionData, PageData } from './$types'

	let { data, form }: { data: PageData; form: ActionData } = $props()

	const venta = $derived(data.recibo.venta)
	const anulada = $derived(venta.estado === 'ANULADA')
	let confirmarAnulacion = $state(false)
	let enviandoAnulacion = $state(false)

	function formatoFecha(fecha: Date | string | undefined) {
		if (!fecha) return '—'
		return new Date(fecha).toLocaleString('es-GT')
	}

	function quetzales(valor: number | undefined) {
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
</script>

<svelte:head>
	<title>Venta #{venta.numero} | Farmacia Villamore</title>
</svelte:head>

<div class="space-y-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="space-y-2">
			<a href="/ventas" class="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground motion-safe:transition-colors">
				<ArrowLeft size={16} />
				Volver a ventas
			</a>
			<div>
				<p class="text-sm font-medium text-primary">Detalle de venta</p>
				<h1 class="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground">
					<ReceiptText size={24} />
					Venta #{venta.numero}
				</h1>
				<p class="mt-1 text-sm text-muted-foreground">{formatoFecha(venta.fecha)}</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<span class={`inline-flex rounded-full border px-3 py-1.5 text-sm font-medium ${anulada ? 'border-red-200 bg-red-100 text-red-700' : 'border-emerald-200 bg-emerald-100 text-emerald-700'}`}>
				{etiquetaEstado(venta.estado)}
			</span>
			<a
				href={`/ventas/${venta.id}/recibo`}
				class="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium hover:bg-accent motion-safe:transition-colors"
			>
				<Printer size={16} />
				Ver recibo
			</a>
			{#if data.puedeAnular && !anulada}
				<button
					type="button"
					onclick={() => (confirmarAnulacion = true)}
					class="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 motion-safe:transition-colors"
				>
					<Ban size={16} />
					Anular venta
				</button>
			{/if}
		</div>
	</div>

	{#if form?.exito}
		<div class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
			{form.exito}
		</div>
	{/if}

	{#if form?.error}
		<div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
			{form.error}
		</div>
	{/if}

	{#if anulada}
		<div class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
			<ShieldAlert size={18} class="mt-0.5 shrink-0" />
			<div>
				<p class="font-medium">Esta venta está anulada</p>
				<p class="text-sm">El recibo se conserva para consulta y el inventario fue repuesto por el proceso de anulación.</p>
			</div>
		</div>
	{/if}

	<div class="grid gap-4 lg:grid-cols-3">
		<section class="rounded-2xl border bg-card p-5 shadow-sm lg:col-span-2">
			<h2 class="text-base font-semibold">Información general</h2>
			<dl class="mt-4 grid gap-4 sm:grid-cols-2">
				<div><dt class="text-sm text-muted-foreground">Número</dt><dd class="font-medium">#{venta.numero}</dd></div>
				<div><dt class="text-sm text-muted-foreground">Fecha</dt><dd class="font-medium">{formatoFecha(venta.fecha)}</dd></div>
				<div><dt class="text-sm text-muted-foreground">Usuario</dt><dd class="font-medium">{venta.usuario ?? '—'}</dd></div>
				<div><dt class="text-sm text-muted-foreground">Cliente</dt><dd class="font-medium">{venta.cliente ?? 'Consumidor final'}</dd></div>
				<div><dt class="text-sm text-muted-foreground">Método de pago</dt><dd class="font-medium">{etiquetaMetodo(venta.metodoPago)}</dd></div>
				<div><dt class="text-sm text-muted-foreground">Estado</dt><dd class="font-medium">{etiquetaEstado(venta.estado)}</dd></div>
			</dl>
		</section>

		<section class="rounded-2xl border bg-card p-5 shadow-sm">
			<h2 class="text-base font-semibold">Totales</h2>
			<div class="mt-4 space-y-2 text-sm">
				<div class="flex justify-between"><span class="text-muted-foreground">Subtotal</span><span>{quetzales(venta.subtotal)}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Descuento</span><span>{quetzales(venta.descuento)}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Impuesto</span><span>{quetzales(venta.impuesto)}</span></div>
				<div class="flex justify-between border-t pt-2 text-base font-semibold"><span>Total</span><span>{quetzales(venta.total)}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Efectivo recibido</span><span>{quetzales(venta.efectivoRecibido)}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Cambio</span><span>{quetzales(venta.cambio)}</span></div>
			</div>
		</section>
	</div>

	<div class="grid gap-4 lg:grid-cols-2">
		<section class="rounded-2xl border bg-card p-5 shadow-sm">
			<h2 class="text-base font-semibold">Receptor</h2>
			<dl class="mt-4 space-y-3 text-sm">
				<div><dt class="text-muted-foreground">Nombre receptor</dt><dd class="font-medium">{formatearTextoVisible(venta.nombreReceptor ?? venta.cliente ?? '') || 'Consumidor final'}</dd></div>
				<div><dt class="text-muted-foreground">NIT receptor</dt><dd class="font-medium">{venta.nitReceptor ?? 'CF'}</dd></div>
				<div><dt class="text-muted-foreground">Dirección receptor</dt><dd class="font-medium">{venta.direccionReceptor ?? '—'}</dd></div>
			</dl>
		</section>

		<section class="rounded-2xl border bg-card p-5 shadow-sm">
			<h2 class="text-base font-semibold">FEL</h2>
			{#if venta.felUuid || venta.felNumeroAutorizacion || venta.felFechaCertificacion || venta.felEstado}
				<dl class="mt-4 space-y-3 text-sm">
					<div><dt class="text-muted-foreground">UUID</dt><dd class="break-all font-medium">{venta.felUuid ?? '—'}</dd></div>
					<div><dt class="text-muted-foreground">Número de autorización</dt><dd class="break-all font-medium">{venta.felNumeroAutorizacion ?? '—'}</dd></div>
					<div><dt class="text-muted-foreground">Fecha de certificación</dt><dd class="font-medium">{formatoFecha(venta.felFechaCertificacion)}</dd></div>
					<div><dt class="text-muted-foreground">Estado FEL</dt><dd class="font-medium">{venta.felEstado ?? '—'}</dd></div>
				</dl>
			{:else}
				<p class="mt-4 text-sm text-muted-foreground">Sin datos FEL registrados para esta venta.</p>
			{/if}
		</section>
	</div>

	<section class="overflow-hidden rounded-2xl border bg-card shadow-sm">
		<div class="border-b px-5 py-4">
			<h2 class="text-base font-semibold">Ítems de la venta</h2>
			<p class="text-sm text-muted-foreground">Se muestra una línea por registro de venta.</p>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full min-w-[980px] text-sm">
				<thead class="bg-muted/40 text-left text-muted-foreground">
					<tr>
						<th class="px-4 py-3 font-medium">Producto</th>
						<th class="px-4 py-3 font-medium">Presentación</th>
						<th class="px-4 py-3 font-medium">Cant.</th>
						<th class="px-4 py-3 font-medium">Precio unit.</th>
						<th class="px-4 py-3 font-medium">Descuento</th>
						<th class="px-4 py-3 font-medium">Subtotal</th>
						<th class="px-4 py-3 font-medium">Lote</th>
						<th class="px-4 py-3 font-medium">Cant. unidades</th>
					</tr>
				</thead>
				<tbody>
					{#each data.recibo.items as item (item.id)}
						<tr class="border-t align-top">
							<td class="px-4 py-3 font-medium text-foreground">{item.producto}</td>
							<td class="px-4 py-3 text-muted-foreground">
								{item.presentacion ?? '—'}
								{#if item.unidad}<span class="text-xs">({item.unidad})</span>{/if}
							</td>
							<td class="px-4 py-3">{item.cantidad}</td>
							<td class="px-4 py-3">{quetzales(item.precioUnit)}</td>
							<td class="px-4 py-3">{quetzales(item.descuento)}</td>
							<td class="px-4 py-3 font-medium">{quetzales(item.subtotal)}</td>
							<td class="px-4 py-3 text-muted-foreground">
								{#if item.numeroLote}
									<div>{item.numeroLote}</div>
									{#if item.loteId}<div class="text-xs">{item.loteId}</div>{/if}
								{:else if item.loteId}
									<div class="text-xs">{item.loteId}</div>
								{:else}
									—
								{/if}
							</td>
							<td class="px-4 py-3">{item.cantidadUnidades ?? '—'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="rounded-2xl border bg-card p-5 shadow-sm">
		<h2 class="text-base font-semibold">Pagos</h2>
		{#if data.recibo.pagos.length === 0}
			<p class="mt-3 text-sm text-muted-foreground">No hay pagos registrados para esta venta.</p>
		{:else}
			<div class="mt-3 space-y-2">
				{#each data.recibo.pagos as pago (pago.id)}
					<div class="flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2 text-sm">
						<span class="font-medium">{etiquetaMetodo(pago.metodoPago)}</span>
						<span>{quetzales(pago.monto)}</span>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>

{#if confirmarAnulacion && data.puedeAnular && !anulada}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="Confirmar anulación">
		<div class="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-xl">
			<div class="flex items-start gap-3">
				<div class="rounded-full bg-red-100 p-2 text-red-700">
					<TriangleAlert size={20} />
				</div>
				<div>
					<h2 class="text-lg font-semibold">Anular venta #{venta.numero}</h2>
					<p class="mt-1 text-sm text-muted-foreground">
						Esta acción marcará la venta como anulada y repondrá el inventario de los ítems con lote. No se puede deshacer.
					</p>
				</div>
			</div>

			<div class="mt-5 flex flex-wrap justify-end gap-2">
				<button
					type="button"
					class="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent motion-safe:transition-colors"
					onclick={() => (confirmarAnulacion = false)}
					disabled={enviandoAnulacion}
				>
					Cancelar
				</button>
				<form
					method="POST"
					action="?/anular"
					use:enhance={() => {
						enviandoAnulacion = true
						return async ({ update }) => {
							await update()
							enviandoAnulacion = false
							confirmarAnulacion = false
						}
					}}
				>
					<button
						type="submit"
						class="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 motion-safe:transition-colors"
						disabled={enviandoAnulacion}
					>
						<Ban size={16} />
						{enviandoAnulacion ? 'Anulando...' : 'Sí, anular venta'}
					</button>
				</form>
			</div>
		</div>
	</div>
{/if}
