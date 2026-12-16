<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import type { PageProps } from './$types'
	let { data }: PageProps = $props()
	const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0)
	const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0)
	function exportarUrl(formato: 'csv' | 'xlsx') {
		const p = new URLSearchParams(data.filtros)
		p.set('reporte', 'cierres')
		p.set('formato', formato)
		return `/reportes/exportar?${p.toString()}`
	}
</script>

<div class="space-y-6">
	<section class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm text-primary"><a href="/reportes" class="hover:underline">Reportes</a> / Cierres</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight">Cierres de ventas</h1>
			<p class="mt-1 text-sm text-muted-foreground">Cierre por día, usuario y método de pago.</p>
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
				</select>
			</label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha inicio</span><input type="date" name="fechaInicio" value={data.filtros.fechaInicio ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Fecha fin</span><input type="date" name="fechaFin" value={data.filtros.fechaFin ?? ''} class="w-full rounded-lg border bg-background px-3 py-2" /></label>
			{#if data.puedeVerOtrosUsuarios}
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Usuario</span>
				<select name="usuarioId" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={!data.filtros.usuarioId}>Todos</option>
					{#each data.usuarios as u}<option value={u.id} selected={data.filtros.usuarioId === u.id}>{u.nombre}</option>{/each}
				</select>
			</label>
			{/if}
			<div class="flex items-end gap-2"><button class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Aplicar</button><a href="/reportes/cierres" class="rounded-lg border px-4 py-2 text-sm">Limpiar</a></div>
		</form>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Cierre por día</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Día</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Efectivo / cambio</th></tr></thead><tbody>
				{#each data.porDia as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.dia}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
			</tbody></table></div>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Cierre por método de pago</h2>
			<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Método</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Efectivo / cambio</th></tr></thead><tbody>
				{#each data.porMetodo as fila}
					<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.metodoPago}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td></tr>
				{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
			</tbody></table></div>
		</article>
	</section>

	{#if data.puedeVerOtrosUsuarios}
	<article class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Cierre por usuario</h2>
		<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Usuario</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Efectivo / cambio</th></tr></thead><tbody>
			{#each data.porUsuario as fila}
				<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.usuario ?? '—'}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td></tr>
			{:else}<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
		</tbody></table></div>
	</article>
	{/if}

	<article class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Cierre por día {data.puedeVerOtrosUsuarios ? '+ usuario ' : ''}+ método</h2>
		<div class="mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Día</th>{#if data.puedeVerOtrosUsuarios}<th class="py-2 pr-3">Usuario</th>{/if}<th class="py-2 pr-3">Método</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Efectivo / cambio</th></tr></thead><tbody>
			{#each data.porDiaUsuarioMetodo as fila}
				<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.dia}</td>{#if data.puedeVerOtrosUsuarios}<td class="py-2 pr-3">{fila.usuario ?? '—'}</td>{/if}<td class="py-2 pr-3">{fila.metodoPago}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td></tr>
			{:else}<tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>{/each}
		</tbody></table></div>
	</article>
</div>
