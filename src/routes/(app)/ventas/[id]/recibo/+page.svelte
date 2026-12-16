<script lang="ts">
	import ArrowLeft from 'lucide-svelte/icons/arrow-left'
	import Printer from 'lucide-svelte/icons/printer'
	import Recibo from '#lib/components/Recibo.svelte'
	import type { PageData } from './$types'

	let { data }: { data: PageData } = $props()

	function imprimir() {
		window.print()
	}
</script>

<svelte:head>
	<title>Recibo venta #{data.recibo.venta.numero} | Farmacia Villamore</title>
</svelte:head>

<div class="space-y-4">
	<div class="no-imprimir mx-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<a
				href={`/ventas/${data.recibo.venta.id}`}
				class="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium hover:bg-accent motion-safe:transition-colors"
			>
				<ArrowLeft size={16} />
				Volver al detalle
			</a>
			<a
				href="/ventas"
				class="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium hover:bg-accent motion-safe:transition-colors"
			>
				Historial
			</a>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<p class="text-xs text-muted-foreground">Para PDF: imprimir y elegir “Guardar como PDF”.</p>
			<button
				type="button"
				onclick={imprimir}
				class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 motion-safe:transition-opacity"
			>
				<Printer size={16} />
				Imprimir / reimprimir
			</button>
		</div>
	</div>

	<Recibo recibo={data.recibo} />
</div>
