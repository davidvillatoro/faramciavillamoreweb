<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import type { PageProps } from './$types'
	let { data }: PageProps = $props()
	const f = $derived(data.filtros as any)
	const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0)
	const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0)
	function exportarUrl(formato: 'csv' | 'xlsx') {
		const p = new URLSearchParams(data.filtros as Record<string, string>)
		p.set('reporte', 'productos')
		p.set('formato', formato)
		return `/reportes/exportar?${p.toString()}`
	}
	let top10 = $derived(data.masVendidos.slice(0, 10))
	let maxValor = $derived(Math.max(1, ...top10.map((item: any) => (f.ordenProductos === 'ingreso' ? item.total : item.cantidad))))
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
		<form class="grid gap-3 md:grid-cols-6" method="GET">
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Rango</span>
				<select name="rango" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={!f.rango}>Personalizado</option>
					<option value="hoy" selected={f.rango==='hoy'}>Hoy</option>
					<option value="ayer" selected={f.rango==='ayer'}>Ayer</option>
					<option value="ultimos_7_dias" selected={f.rango==='ultimos_7_dias'}>Últimos 7 días</option>
					<option value="mes" selected={f.rango==='mes'}>Este mes</option>
					<option value="mes_anterior" selected={f.rango==='mes_anterior'}>Mes anterior</option>
					<option value="anio" selected={f.rango==='anio'}>Este año</option>
				</select>
			</label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha inicio</span><input type="date" name="fechaInicio" value={f.fechaInicio ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha fin</span><input type="date" name="fechaFin" value={f.fechaFin ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Top</span>
				<select name="limite" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="10" selected={(f.limite ?? '50')==='10'}>10</option>
					<option value="25" selected={(f.limite ?? '50')==='25'}>25</option>
					<option value="50" selected={(f.limite ?? '50')==='50'}>50</option>
					<option value="100" selected={(f.limite ?? '50')==='100'}>100</option>
				</select>
			</label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Ordenar por</span>
				<select name="ordenProductos" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="cantidad" selected={(f.ordenProductos ?? 'cantidad')==='cantidad'}>Cantidad vendida</option>
					<option value="ingreso" selected={f.ordenProductos==='ingreso'}>Ingreso generado</option>
				</select>
			</label>
			<label class="text-sm md:col-span-2"><span class="mb-1 block text-muted-foreground">Búsqueda</span><input type="search" name="busqueda" value={f.busqueda ?? ''} placeholder="Producto, código, lote..." class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<div class="md:col-span-6 flex gap-2"><button class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Aplicar</button><a href="/reportes/productos" class="rounded-lg border px-4 py-2 text-sm">Limpiar</a></div>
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

	<section class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Top 10 (gráfico)</h2>
		<p class="text-sm text-muted-foreground">Barras proporcionales según {f.ordenProductos === 'ingreso' ? 'ingreso generado' : 'cantidad vendida'}.</p>
		<div class="mt-4 space-y-3">
			{#each top10 as fila}
				{@const valor = data.filtros.ordenProductos === 'ingreso' ? fila.total : fila.cantidad}
				{@const ancho = maxValor > 0 ? Math.round((valor / maxValor) * 100) : 0}
				<div class="space-y-1">
					<div class="flex justify-between text-sm"><span class="font-medium">{formatearTextoVisible(fila.producto)}</span><span class="text-muted-foreground">{data.filtros.ordenProductos === 'ingreso' ? moneda(valor) : num(valor)}</span></div>
					<div class="h-3 w-full rounded bg-muted"><div class="h-3 rounded bg-primary" style="width: {ancho}%"></div></div>
				</div>
			{:else}
				<p class="text-sm text-muted-foreground">Sin datos para mostrar.</p>
			{/each}
		</div>
	</section>

	{@render tablaProductos('Productos más vendidos', f.ordenProductos === 'ingreso' ? 'Ordenados por ingreso generado.' : 'Ordenados por cantidad vendida.', data.masVendidos)}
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
