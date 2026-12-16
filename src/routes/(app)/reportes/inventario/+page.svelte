<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import StatCard from '#lib/components/StatCard.svelte'
	import Boxes from 'lucide-svelte/icons/boxes'
	import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
	import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign'
	import PackageX from 'lucide-svelte/icons/package-x'
	import type { PageProps } from './$types'
	let { data }: PageProps = $props()
	const moneda = (v: number | null | undefined) => v === null || v === undefined ? 'Sin dato' : new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v)
	const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0)
	const fmtFecha = (v: string | Date) => new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium' }).format(new Date(v))
	function exportarUrl(formato: 'csv' | 'xlsx') {
		const p = new URLSearchParams(data.filtros)
		p.set('reporte', 'inventario')
		p.set('formato', formato)
		return `/reportes/exportar?${p.toString()}`
	}
</script>

<div class="space-y-6">
	<section class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm text-primary"><a href="/reportes" class="hover:underline">Reportes</a> / Inventario</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight">Reporte de inventario</h1>
			<p class="mt-1 text-sm text-muted-foreground">Existencias, stock bajo/cero, lotes, vencimientos, FEFO y valor de inventario.</p>
		</div>
		{#if data.puedeExportar}
			<div class="flex gap-2">
				<a class="rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent" href={exportarUrl('csv')} data-sveltekit-reload>Exportar CSV</a>
				<a class="rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent" href={exportarUrl('xlsx')} data-sveltekit-reload>Exportar Excel</a>
			</div>
		{/if}
	</section>

	<section class="rounded-xl border bg-card p-4 shadow-sm">
		<form class="grid gap-3 md:grid-cols-4" method="GET">
			<label class="text-sm md:col-span-2"><span class="mb-1 block text-muted-foreground">Búsqueda</span><input type="search" name="busqueda" value={data.filtros.busqueda ?? ''} placeholder="Producto, código, lote..." class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<div class="flex items-end gap-2 md:col-span-2"><button class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Aplicar</button><a href="/reportes/inventario" class="rounded-lg border px-4 py-2 text-sm">Limpiar</a></div>
		</form>
	</section>

	<section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard titulo="Presentaciones" valor={String(data.porPresentacion.filter((p) => !p.esServicio).length)} descripcion="Presentaciones no servicio" icono={Boxes} />
		<StatCard titulo="Stock bajo" valor={String(data.bajos.length)} descripcion="Disponible <= stock mínimo" icono={TriangleAlert} />
		<StatCard titulo="Stock cero" valor={String(data.ceros.length)} descripcion="Sin existencias disponibles" icono={PackageX} />
		{#if data.puedeVerCostos && data.valor}
			<StatCard titulo="Valor en costo" valor={moneda(data.valor.valorCosto)} descripcion="Solo items con costo" icono={BadgeDollarSign} />
		{:else}
			<StatCard titulo="Lotes vencidos" valor={String(data.vencidos.length)} descripcion="Con cantidad disponible > 0" icono={TriangleAlert} />
		{/if}
	</section>

	{#if data.puedeVerCostos && data.valor}
	<section class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Valor de inventario</h2>
		<p class="mt-1 text-sm text-muted-foreground">Costo: <span class="font-medium text-foreground">{moneda(data.valor.valorCosto)}</span> · Venta potencial: <span class="font-medium text-foreground">{moneda(data.valor.valorVentaPotencial)}</span> · Con costo: {data.valor.productosConCosto} · Sin costo: {data.valor.productosSinCosto}</p>
	</section>
	{/if}

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Stock bajo</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Presentación</th><th class="py-2 pr-3">Disponible</th><th class="py-2">Mínimo</th></tr></thead><tbody>
				{#each data.bajos.slice(0, 30) as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.presentacion}</td><td class="py-2 pr-3 text-amber-600 font-medium">{num(fila.disponible)}</td><td class="py-2">{num(fila.stockMinimo)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">No hay productos con stock bajo.</td></tr>{/each}
			</tbody></table></div>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Lotes próximos a vencer</h2>
			<p class="text-sm text-muted-foreground">Próximos 7 días / 30 días (con cantidad disponible).</p>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Lote</th><th class="py-2 pr-3">Vence</th><th class="py-2">Disponible</th></tr></thead><tbody>
				{#each data.proximos30.slice(0, 30) as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.numeroLote}</td><td class="py-2 pr-3">{fmtFecha(fila.fechaVencimiento)} <span class="text-xs text-muted-foreground">({fila.diasParaVencer} d)</span></td><td class="py-2">{num(fila.cantidadDisponibleLote)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">No hay lotes próximos a vencer.</td></tr>{/each}
			</tbody></table></div>
		</article>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Lotes vencidos (con existencia)</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Lote</th><th class="py-2 pr-3">Venció</th><th class="py-2">Disponible</th></tr></thead><tbody>
				{#each data.vencidos.slice(0, 30) as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.numeroLote}</td><td class="py-2 pr-3">{fmtFecha(fila.fechaVencimiento)}</td><td class="py-2">{num(fila.cantidadDisponibleLote)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">No hay lotes vencidos con existencia.</td></tr>{/each}
			</tbody></table></div>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Orden FEFO (sugerido)</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Lote</th><th class="py-2 pr-3">Vence</th><th class="py-2">Disponible</th></tr></thead><tbody>
				{#each data.fefo.slice(0, 30) as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.numeroLote}</td><td class="py-2 pr-3">{fmtFecha(fila.fechaVencimiento)}</td><td class="py-2">{num(fila.cantidadDisponibleLote)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin lotes disponibles.</td></tr>{/each}
			</tbody></table></div>
		</article>
	</section>

	<article class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Existencias por presentación</h2>
		<p class="text-sm text-muted-foreground">Incluye disponibles, mínimo y valor (si hay costo).</p>
		<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Presentación</th><th class="py-2 pr-3">Disponible</th><th class="py-2 pr-3">Mínimo</th>{#if data.puedeVerCostos}<th class="py-2 pr-3">Valor costo</th><th class="py-2">Valor venta</th>{/if}</tr></thead><tbody>
			{#each data.porPresentacion.filter((p) => !p.esServicio).slice(0, 60) as fila}
				<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.presentacion}</td><td class="py-2 pr-3">{num(fila.disponible)}</td><td class="py-2 pr-3">{num(fila.stockMinimo)}</td>{#if data.puedeVerCostos}<td class="py-2 pr-3">{moneda(fila.valorCosto)}</td><td class="py-2">{moneda(fila.valorVentaPotencial)}</td>{/if}</tr>
			{:else}<tr><td colspan={data.puedeVerCostos ? 6 : 4} class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
		</tbody></table></div>
	</article>
</div>
