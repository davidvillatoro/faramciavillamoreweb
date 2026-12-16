<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import StatCard from '#lib/components/StatCard.svelte'
	import Receipt from 'lucide-svelte/icons/receipt'
	import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign'
	import Wallet from 'lucide-svelte/icons/wallet'
	import Ban from 'lucide-svelte/icons/ban'
	import type { PageProps } from './$types'

	let { data }: PageProps = $props()
	const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0)
	const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0)
	const fmtFecha = (v: string | Date) => new Intl.DateTimeFormat('es-GT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(v))

	function exportarUrl(formato: 'csv' | 'xlsx') {
		const p = new URLSearchParams(data.filtros)
		p.set('reporte', 'ventas')
		p.set('formato', formato)
		return `/reportes/exportar?${p.toString()}`
	}
</script>

<div class="space-y-6">
	<section class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm text-primary"><a href="/reportes" class="hover:underline">Reportes</a> / Ventas</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight">Reporte de ventas</h1>
			<p class="mt-1 text-sm text-muted-foreground">Resumen, período, método de pago, usuario, cliente y anuladas.</p>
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
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Método</span>
				<select name="metodoPago" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={!data.filtros.metodoPago}>Todos</option>
					<option value="EFECTIVO" selected={data.filtros.metodoPago==='EFECTIVO'}>Efectivo</option>
					<option value="TARJETA" selected={data.filtros.metodoPago==='TARJETA'}>Tarjeta</option>
					<option value="TRANSFERENCIA" selected={data.filtros.metodoPago==='TRANSFERENCIA'}>Transferencia</option>
					<option value="MIXTO" selected={data.filtros.metodoPago==='MIXTO'}>Mixto</option>
				</select>
			</label>
			<label class="text-sm"><span class="mb-1 block text-muted-foreground">Estado</span>
				<select name="estado" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={!data.filtros.estado}>Todos</option>
					<option value="COMPLETADA" selected={data.filtros.estado==='COMPLETADA'}>Completada</option>
					<option value="ANULADA" selected={data.filtros.estado==='ANULADA'}>Anulada</option>
					<option value="PENDIENTE" selected={data.filtros.estado==='PENDIENTE'}>Pendiente</option>
					<option value="FACTURADA" selected={data.filtros.estado==='FACTURADA'}>Facturada</option>
				</select>
			</label>
			<div class="md:col-span-5 flex gap-2">
				<button class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Aplicar</button>
				<a href="/reportes/ventas" class="rounded-lg border px-4 py-2 text-sm">Limpiar</a>
			</div>
		</form>
	</section>

	<section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard titulo="Ventas completadas" valor={String(data.resumen.cantidadCompletadas)} descripcion="Conteo de ventas válidas" icono={Receipt} />
		<StatCard titulo="Total vendido" valor={moneda(data.resumen.total)} descripcion="Ingresos completados" icono={BadgeDollarSign} />
		<StatCard titulo="Ticket promedio" valor={moneda(data.resumen.ticketPromedio)} descripcion="Total / ventas completadas" icono={Wallet} />
		<StatCard titulo="Anuladas" valor={String(data.resumen.cantidadAnuladas)} descripcion="No cuentan como ingreso" icono={Ban} />
	</section>

	<section class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Detalle de ventas</h2>
		<p class="text-sm text-muted-foreground">Mostrando {data.ventas.filas.length} de {data.ventas.total} registros.</p>
		<div class="mt-4 overflow-x-auto">
			<table class="w-full text-sm">
				<thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">No.</th><th class="py-2 pr-3">Fecha</th><th class="py-2 pr-3">Cliente</th>{#if data.puedeVerOtrosUsuarios}<th class="py-2 pr-3">Usuario</th>{/if}<th class="py-2 pr-3">Método</th><th class="py-2 pr-3">Estado</th><th class="py-2 pr-3">Total</th></tr></thead>
				<tbody>
					{#if data.ventas.filas.length === 0}
						<tr><td colspan={data.puedeVerOtrosUsuarios ? 7 : 6} class="py-6 text-center text-muted-foreground">No hay ventas para los filtros.</td></tr>
					{:else}
						{#each data.ventas.filas as v}
							<tr class="border-b last:border-0">
								<td class="py-2 pr-3">#{v.numero}</td>
								<td class="py-2 pr-3">{fmtFecha(v.fecha)}</td>
								<td class="py-2 pr-3">{v.cliente ?? v.nitReceptor ?? 'CF'}</td>
								{#if data.puedeVerOtrosUsuarios}<td class="py-2 pr-3">{v.usuario}</td>{/if}
								<td class="py-2 pr-3">{v.metodoPago}</td>
								<td class="py-2 pr-3">{v.estado}</td>
								<td class="py-2 pr-3 font-medium">{moneda(v.total)}</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Por método de pago</h2>
			<p class="text-sm text-muted-foreground">MIXTO desglosa pagos reales.</p>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Método</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Desglose MIXTO</th></tr></thead>
				<tbody>
					{#each data.porMetodo as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.metodoPago}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2 text-muted-foreground">{fila.desglosePagos.length ? fila.desglosePagos.map((p)=>`${p.metodoPago}: ${moneda(p.monto)}`).join(' · ') : '—'}</td></tr>
					{:else}
						<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>
					{/each}
				</tbody></table>
			</div>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Por período (día)</h2>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Período</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Ticket</th></tr></thead>
				<tbody>
					{#each data.porDia as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.periodo}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.ticketPromedio)}</td></tr>
					{:else}
						<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>
					{/each}
				</tbody></table>
			</div>
		</article>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Por cliente / NIT</h2>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Cliente</th><th class="py-2 pr-3">NIT</th><th class="py-2 pr-3">Ventas</th><th class="py-2">Total</th></tr></thead>
				<tbody>
					{#each data.porCliente as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.cliente}</td><td class="py-2 pr-3">{fila.nitReceptor ?? '—'}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2">{moneda(fila.total)}</td></tr>
					{:else}
						<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>
					{/each}
				</tbody></table>
			</div>
		</article>
		{#if data.puedeVerOtrosUsuarios}
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<h2 class="text-lg font-semibold">Por usuario</h2>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">Usuario</th><th class="py-2 pr-3">Ventas</th><th class="py-2 pr-3">Total</th><th class="py-2">Ticket</th></tr></thead>
				<tbody>
					{#each data.porUsuario as fila}
						<tr class="border-b last:border-0"><td class="py-2 pr-3">{fila.usuario}</td><td class="py-2 pr-3">{num(fila.cantidadVentas)}</td><td class="py-2 pr-3">{moneda(fila.total)}</td><td class="py-2">{moneda(fila.ticketPromedio)}</td></tr>
					{:else}
						<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin datos.</td></tr>
					{/each}
				</tbody></table>
			</div>
		</article>
		{/if}
	</section>

	<section class="rounded-xl border bg-card p-5 shadow-sm">
		<h2 class="text-lg font-semibold">Ventas anuladas</h2>
		<p class="text-sm text-muted-foreground">Las anuladas no cuentan como ingreso.</p>
		<div class="mt-4 overflow-x-auto">
			<table class="w-full text-sm"><thead><tr class="border-b text-left text-muted-foreground"><th class="py-2 pr-3">No.</th><th class="py-2 pr-3">Fecha</th><th class="py-2 pr-3">Cliente</th>{#if data.puedeVerOtrosUsuarios}<th class="py-2 pr-3">Usuario</th>{/if}<th class="py-2 pr-3">Método</th><th class="py-2">Total</th></tr></thead>
			<tbody>
				{#each data.anuladas as v}
					<tr class="border-b last:border-0"><td class="py-2 pr-3">#{v.numero}</td><td class="py-2 pr-3">{fmtFecha(v.fecha)}</td><td class="py-2 pr-3">{v.cliente ?? 'CF'}</td>{#if data.puedeVerOtrosUsuarios}<td class="py-2 pr-3">{v.usuario}</td>{/if}<td class="py-2 pr-3">{v.metodoPago}</td><td class="py-2">{moneda(v.total)}</td></tr>
				{:else}
					<tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="py-6 text-center text-muted-foreground">Sin ventas anuladas en el período.</td></tr>
				{/each}
			</tbody></table>
		</div>
	</section>
</div>
