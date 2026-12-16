<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import type { PageProps } from './$types'
	let { data }: PageProps = $props()
	const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0)
	const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0)
	function exportarUrl(formato: 'csv' | 'xlsx') {
		const p = new URLSearchParams(data.filtros)
		p.set('reporte', 'productos')
		p.set('formato', formato)
		return `/reportes/exportar?${p.toString()}`
	}
</script>

<div class="space-y-6">
	<section class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm text-primary"><a href="/reportes" class="hover:underline">Reportes</a> / Productos</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight">Reporte de productos</h1>
			<p class="mt-1 text-sm text-muted-foreground">Ventas por producto, presentación, categoría, laboratorio, lote y productos sin movimiento.</p>
		</div>
		{#if data.puedeExportar}
			<div class="flex gap-2">
				<a class="rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent" href={exportarUrl('csv')} data-sveltekit-reload>Exportar CSV</a>
				<a class="rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent" href={exportarUrl('xlsx')} data-sveltekit-reload>Exportar Excel</a>
			</div>
		{/if}
	</section>

	<section class="rounded-xl border bg-card p-4 shadow-sm">
		<form class="grid gap-3 md:grid-cols-5" method="GET">
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Rango</span>
				<select name="rango" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={!data.filtros.rango}>Personalizado</option>
					<option value="hoy" selected={data.filtros.rango==='hoy'}>Hoy</option>
					<option value="ayer" selected={data.filtros.rango==='ayer'}>Ayer</option>
					<option value="ultimos_7_dias" selected={data.filtros.rango==='ultimos_7_dias'}>Últimos 7 días</option>
					<option value="mes" selected={data.filtros.rango==='mes'}>Este mes</option>
					<option value="mes_anterior" selected={data.filtros.rango==='mes_anterior'}>Mes anterior</option>
					<option value="anio" selected={data.filtros.rango==='anio'}>Este año</option>
				</select>
			</label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha inicio</span><input type="date" name="fechaInicio" value={data.filtros.fechaInicio ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha fin</span><input type="date" name="fechaFin" value={data.filtros.fechaFin ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<label class="text-sm md:col-span-2"><span class="mb-1 block text-muted-foreground">Búsqueda</span><input type="search" name="busqueda" value={data.filtros.busqueda ?? ''} placeholder="Producto, código, lote..." class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<div class="md:col-span-5 flex gap-2"><button class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Aplicar</button><a href="/reportes/productos" class="rounded-lg border px-4 py-2 text-sm">Limpiar</a></div>
		</form>
	</section>

	{#snippet tablaProductos(titulo: string, descripcion: string, filas: any[])}
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">{titulo}</h2>
			<p class="text-sm text-muted-foreground">{descripcion}</p>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm">
					<thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Presentación</th><th class="py-2 pr-3">Cantidad</th><th class="py-2 pr-3">Subtotal</th><th class="py-2 pr-3">Descuento</th><th class="py-2 pr-3">Total</th><th class="py-2">Ventas</th></tr></thead>
					<tbody>
						{#each filas as fila}
							<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3 text-muted-foreground">{fila.presentacion}</td><td class="py-2 pr-3">{num(fila.cantidad)}</td><td class="py-2 pr-3">{moneda(fila.subtotal)}</td><td class="py-2 pr-3">{moneda(fila.descuento)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{num(fila.numeroVentas)}</td></tr>
						{:else}
							<tr><td colspan="7" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</article>
	{/snippet}

	{@render tablaProductos('Productos más vendidos', 'Ordenados por cantidad vendida.', data.masVendidos)}
	{@render tablaProductos('Productos menos vendidos', 'Productos con ventas en el período, ordenados de menor a mayor.', data.menosVendidos)}

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Ventas por categoría</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Categoría</th><th class="py-2 pr-3">Cantidad</th><th class="py-2 pr-3">Total</th><th class="py-2">Ventas</th></tr></thead><tbody>
				{#each data.porCategoria as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3">{formatearTextoVisible(fila.nombre)}</td><td class="py-2 pr-3">{num(fila.cantidad)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{num(fila.numeroVentas)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
			</tbody></table></div>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Ventas por laboratorio</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Laboratorio</th><th class="py-2 pr-3">Cantidad</th><th class="py-2 pr-3">Total</th><th class="py-2">Ventas</th></tr></thead><tbody>
				{#each data.porLaboratorio as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3">{formatearTextoVisible(fila.nombre)}</td><td class="py-2 pr-3">{num(fila.cantidad)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{num(fila.numeroVentas)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
			</tbody></table></div>
		</article>
	</section>

	<article class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Ventas por presentación / lote</h2>
		<p class="text-sm text-muted-foreground">Detalle por presentación y por lote (lote no infla total de venta; se muestra total por ítems).</p>
		<div class="mt-4 grid gap-4 xl:grid-cols-2">
			<div class="overflow-x-auto">
				<h3 class="mb-2 text-sm font-medium">Por presentación</h3>
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Presentación</th><th class="py-2 pr-3">Cantidad</th><th class="py-2">Total</th></tr></thead><tbody>
					{#each data.porPresentacion.slice(0, 30) as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.presentacion}</td><td class="py-2 pr-3">{num(fila.cantidad)}</td><td class="py-2">{moneda(fila.total)}</td></tr>
					{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
				</tbody></table>
			</div>
			<div class="overflow-x-auto">
				<h3 class="mb-2 text-sm font-medium">Por lote</h3>
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Lote</th><th class="py-2 pr-3">Cantidad</th><th class="py-2">Total</th></tr></thead><tbody>
					{#each data.porLote.slice(0, 30) as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.numeroLote}</td><td class="py-2 pr-3">{num(fila.cantidad)}</td><td class="py-2">{moneda(fila.total)}</td></tr>
					{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
				</tbody></table>
			</div>
		</div>
	</article>

	<article class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Productos sin movimiento</h2>
		<p class="text-sm text-muted-foreground">Presentaciones activas sin ventas completadas en el período seleccionado.</p>
		<div class="mt-4 overflow-x-auto">
			<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Producto</th><th class="py-2 pr-3">Presentación</th><th class="py-2">Categoría</th></tr></thead>
			<tbody>
				{#each data.sinMovimiento.slice(0, 50) as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3 font-medium">{formatearTextoVisible(fila.producto)}</td><td class="py-2 pr-3">{fila.presentacion}</td><td class="py-2 text-muted-foreground">{fila.categoria ?? '—'}</td></tr>
				{:else}<tr><td colspan="3" class="py-6 text-center text-muted-foreground">Todos los productos tuvieron movimiento en el período.</td></tr>{/each}
			</tbody></table>
		</div>
	</article>
</div>
