<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
	import StatCard from '#lib/components/StatCard.svelte'
	import BarChart3 from 'lucide-svelte/icons/bar-chart-3'
	import Receipt from 'lucide-svelte/icons/receipt'
	import Wallet from 'lucide-svelte/icons/wallet'
	import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign'
	import Boxes from 'lucide-svelte/icons/boxes'
	import Users from 'lucide-svelte/icons/users'
	import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet'
	import Download from 'lucide-svelte/icons/download'
	import ArrowRight from 'lucide-svelte/icons/arrow-right'
	import type { PageProps } from './$types'

	let { data }: PageProps = $props()

	function moneda(valor: number): string {
		return new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ', maximumFractionDigits: 2 }).format(valor ?? 0)
	}
	function numero(valor: number): string {
		return new Intl.NumberFormat('es-GT', { maximumFractionDigits: 2 }).format(valor ?? 0)
	}
	function fecha(valor: string | Date): string {
		const d = typeof valor === 'string' ? new Date(valor) : valor
		return new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium' }).format(d)
	}

	function urlExportar(reporte: string, formato: 'csv' | 'xlsx'): string {
		const params = new URLSearchParams()
		params.set('reporte', reporte)
		params.set('formato', formato)
		const f = data.filtros
		if (f.fechaInicio) params.set('fechaInicio', f.fechaInicio)
		if (f.fechaFin) params.set('fechaFin', f.fechaFin)
		if (f.rango) params.set('rango', f.rango)
		if (f.metodoPago) params.set('metodoPago', f.metodoPago)
		if (f.estado) params.set('estado', f.estado)
		if (f.usuarioId) params.set('usuarioId', f.usuarioId)
		if (f.clienteId) params.set('clienteId', f.clienteId)
		if (f.busqueda) params.set('busqueda', f.busqueda)
		return `/reportes/exportar?${params.toString()}`
	}

	const rangos = [
		{ value: '', label: 'Personalizado' },
		{ value: 'hoy', label: 'Hoy' },
		{ value: 'ayer', label: 'Ayer' },
		{ value: 'ultimos_7_dias', label: 'Últimos 7 días' },
		{ value: 'mes', label: 'Este mes' },
		{ value: 'mes_anterior', label: 'Mes anterior' },
		{ value: 'anio', label: 'Este año' },
	]
</script>

<div class="space-y-6">
	<section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
		<div>
			<p class="text-sm font-medium text-primary">Centro de reportes</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Reportes operativos</h1>
			<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
				Consulta ventas, inventario y cierres con filtros por fecha y exportación. Los indicadores de ingresos se calculan sobre ventas completadas.
			</p>
		</div>
		{#if data.puedeExportar}
			<div class="flex flex-wrap gap-2">
				<a class="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium hover:bg-accent" href={urlExportar('ventas', 'csv')} data-sveltekit-reload>
					<Download size={16} /> CSV ventas
				</a>
				<a class="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium hover:bg-accent" href={urlExportar('ventas', 'xlsx')} data-sveltekit-reload>
					<FileSpreadsheet size={16} /> Excel ventas
				</a>
			</div>
		{/if}
	</section>

	<section class="rounded-xl border bg-card p-4 shadow-sm">
		<form class="grid gap-3 md:grid-cols-2 xl:grid-cols-6" method="GET">
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Rango</span>
				<select name="rango" class="w-full rounded-lg border bg-background px-3 py-2">
					{#each rangos as rango}
						<option value={rango.value} selected={data.filtros.rango === rango.value}>{rango.label}</option>
					{/each}
				</select>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Fecha inicio</span>
				<input type="date" name="fechaInicio" class="w-full rounded-lg border bg-background px-3 py-2" value={data.filtros.fechaInicio} />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Fecha fin</span>
				<input type="date" name="fechaFin" class="w-full rounded-lg border bg-background px-3 py-2" value={data.filtros.fechaFin} />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Método de pago</span>
				<select name="metodoPago" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={data.filtros.metodoPago === ''}>Todos</option>
					<option value="EFECTIVO" selected={data.filtros.metodoPago === 'EFECTIVO'}>Efectivo</option>
					<option value="TARJETA" selected={data.filtros.metodoPago === 'TARJETA'}>Tarjeta</option>
					<option value="TRANSFERENCIA" selected={data.filtros.metodoPago === 'TRANSFERENCIA'}>Transferencia</option>
					<option value="MIXTO" selected={data.filtros.metodoPago === 'MIXTO'}>Mixto</option>
					<option value="CREDITO" selected={data.filtros.metodoPago === 'CREDITO'}>Crédito</option>
				</select>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Estado</span>
				<select name="estado" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={data.filtros.estado === ''}>Todos</option>
					<option value="COMPLETADA" selected={data.filtros.estado === 'COMPLETADA'}>Completada</option>
					<option value="ANULADA" selected={data.filtros.estado === 'ANULADA'}>Anulada</option>
					<option value="PENDIENTE" selected={data.filtros.estado === 'PENDIENTE'}>Pendiente</option>
					<option value="FACTURADA" selected={data.filtros.estado === 'FACTURADA'}>Facturada</option>
				</select>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-muted-foreground">Cliente</span>
				<select name="clienteId" class="w-full rounded-lg border bg-background px-3 py-2">
					<option value="" selected={data.filtros.clienteId === ''}>Todos</option>
					{#each data.clientes as cliente}
						<option value={cliente.id} selected={data.filtros.clienteId === cliente.id}>{formatearTextoVisible(cliente.nombre)}</option>
					{/each}
				</select>
			</label>

			<label class="text-sm xl:col-span-2">
				<span class="mb-1 block text-muted-foreground">Usuario</span>
				<select name="usuarioId" class="w-full rounded-lg border bg-background px-3 py-2" disabled={!data.puedeVerOtrosUsuarios}>
					{#if data.puedeVerOtrosUsuarios}
						<option value="" selected={data.filtros.usuarioId === ''}>Todos</option>
					{/if}
					{#each data.usuarios as usuario}
						<option value={usuario.id} selected={data.filtros.usuarioId === usuario.id}>{formatearTextoVisible(usuario.nombre)}</option>
					{/each}
				</select>
			</label>
			<label class="text-sm xl:col-span-2">
				<span class="mb-1 block text-muted-foreground">Búsqueda</span>
				<input type="search" name="busqueda" class="w-full rounded-lg border bg-background px-3 py-2" placeholder="Cliente, NIT, usuario, producto..." value={data.filtros.busqueda} />
			</label>
			<div class="flex items-end gap-2 xl:col-span-2">
				<button type="submit" class="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95">Aplicar filtros</button>
				<a href="/reportes" class="inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent">Limpiar</a>
			</div>
		</form>
	</section>

	<section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard titulo="Ventas completadas" valor={String(data.resumen.cantidadCompletadas)} descripcion="Ingresos válidos del período" icono={Receipt} />
		<StatCard titulo="Total vendido" valor={moneda(data.resumen.total)} descripcion="Solo ventas completadas" icono={BadgeDollarSign} />
		<StatCard titulo="Ticket promedio" valor={moneda(data.resumen.ticketPromedio)} descripcion="Promedio por venta completada" icono={Wallet} />
		<StatCard titulo="Ventas anuladas" valor={String(data.resumen.cantidadAnuladas)} descripcion="No cuentan como ingreso" icono={BarChart3} />
	</section>

	<section class="grid gap-4 lg:grid-cols-3">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<p class="text-sm text-muted-foreground">Subtotal (completadas)</p>
			<p class="mt-2 text-2xl font-semibold">{moneda(data.resumen.subtotal)}</p>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<p class="text-sm text-muted-foreground">Descuento</p>
			<p class="mt-2 text-2xl font-semibold">{moneda(data.resumen.descuento)}</p>
		</article>
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<p class="text-sm text-muted-foreground">Efectivo recibido / cambio</p>
			<p class="mt-2 text-2xl font-semibold">{moneda(data.resumen.efectivoRecibido)}</p>
			<p class="mt-1 text-xs text-muted-foreground">Cambio: {moneda(data.resumen.cambio)}</p>
		</article>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-lg font-semibold">Accesos a reportes</h2>
					<p class="text-sm text-muted-foreground">Detalle por área operativa.</p>
				</div>
			</div>
			<div class="mt-4 grid gap-3 sm:grid-cols-2">
				<a class="group rounded-lg border p-4 hover:bg-accent/40" href="/reportes/ventas">
					<div class="flex items-center justify-between"><span class="font-medium">Ventas</span><ArrowRight size={16} class="text-muted-foreground group-hover:text-foreground" /></div>
					<p class="mt-1 text-sm text-muted-foreground">Período, método, cliente, estado.</p>
				</a>
				<a class="group rounded-lg border p-4 hover:bg-accent/40" href="/reportes/productos">
					<div class="flex items-center justify-between"><span class="font-medium">Productos</span><ArrowRight size={16} class="text-muted-foreground group-hover:text-foreground" /></div>
					<p class="mt-1 text-sm text-muted-foreground">Más vendidos, menos vendidos, sin movimiento.</p>
				</a>
				<a class="group rounded-lg border p-4 hover:bg-accent/40" href="/reportes/inventario">
					<div class="flex items-center justify-between"><span class="font-medium">Inventario</span><ArrowRight size={16} class="text-muted-foreground group-hover:text-foreground" /></div>
					<p class="mt-1 text-sm text-muted-foreground">Stock, lotes, vencimientos, FEFO.</p>
				</a>
				<a class="group rounded-lg border p-4 hover:bg-accent/40" href="/reportes/cierres">
					<div class="flex items-center justify-between"><span class="font-medium">Cierres</span><ArrowRight size={16} class="text-muted-foreground group-hover:text-foreground" /></div>
					<p class="mt-1 text-sm text-muted-foreground">Cierre por día, usuario y método.</p>
				</a>
			</div>
		</article>

		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-lg font-semibold">Ventas por método de pago</h2>
					<p class="text-sm text-muted-foreground">MIXTO muestra desglose desde pagos.</p>
				</div>
				<Boxes size={18} class="text-muted-foreground" />
			</div>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b text-left text-muted-foreground">
							<th class="py-2 pr-3 font-medium">Método</th>
							<th class="py-2 pr-3 font-medium">Cantidad</th>
							<th class="py-2 pr-3 font-medium">Total</th>
							<th class="py-2 font-medium">Desglose MIXTO</th>
						</tr>
					</thead>
					<tbody>
						{#if data.porMetodoPago.length === 0}
							<tr><td colspan="4" class="py-6 text-center text-muted-foreground">No hay datos para los filtros seleccionados.</td></tr>
						{:else}
							{#each data.porMetodoPago as fila}
								<tr class="border-b last:border-0">
									<td class="py-2 pr-3 font-medium">{fila.metodoPago}</td>
									<td class="py-2 pr-3">{numero(fila.cantidadVentas)}</td>
									<td class="py-2 pr-3">{moneda(fila.total)}</td>
									<td class="py-2 text-muted-foreground">
										{#if fila.desglosePagos.length === 0}
											—
										{:else}
											{fila.desglosePagos.map((p) => `${p.metodoPago}: ${moneda(p.monto)}`).join(' · ')}
										{/if}
									</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</article>
	</section>

	<section class="grid gap-4 xl:grid-cols-2">
		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-lg font-semibold">Productos más vendidos</h2>
					<p class="text-sm text-muted-foreground">Top por cantidad en el período.</p>
				</div>
				<a class="text-sm font-medium text-primary hover:underline" href="/reportes/productos">Ver reporte</a>
			</div>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b text-left text-muted-foreground">
							<th class="py-2 pr-3 font-medium">Producto</th>
							<th class="py-2 pr-3 font-medium">Presentación</th>
							<th class="py-2 pr-3 font-medium">Cantidad</th>
							<th class="py-2 font-medium">Total</th>
						</tr>
					</thead>
					<tbody>
						{#if data.masVendidos.length === 0}
							<tr><td colspan="4" class="py-6 text-center text-muted-foreground">Sin ventas en el período.</td></tr>
						{:else}
							{#each data.masVendidos as fila}
								<tr class="border-b last:border-0">
									<td class="py-2 pr-3 font-medium">{fila.producto}</td>
									<td class="py-2 pr-3 text-muted-foreground">{fila.presentacion}</td>
									<td class="py-2 pr-3">{numero(fila.cantidad)}</td>
									<td class="py-2">{moneda(fila.total)}</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</article>

		<article class="rounded-xl border bg-card p-5 shadow-sm">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-lg font-semibold">Ventas por día</h2>
					<p class="text-sm text-muted-foreground">Tendencia del período seleccionado.</p>
				</div>
				<a class="text-sm font-medium text-primary hover:underline" href="/reportes/ventas">Ver detalle</a>
			</div>
			<div class="mt-4 overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="border-b text-left text-muted-foreground">
							<th class="py-2 pr-3 font-medium">Día</th>
							<th class="py-2 pr-3 font-medium">Ventas</th>
							<th class="py-2 pr-3 font-medium">Total</th>
							<th class="py-2 font-medium">Ticket</th>
						</tr>
					</thead>
					<tbody>
						{#if data.porPeriodo.length === 0}
							<tr><td colspan="4" class="py-6 text-center text-muted-foreground">No hay datos para mostrar.</td></tr>
						{:else}
							{#each data.porPeriodo.slice(-10) as fila}
								<tr class="border-b last:border-0">
									<td class="py-2 pr-3">{fila.periodo}</td>
									<td class="py-2 pr-3">{numero(fila.cantidadVentas)}</td>
									<td class="py-2 pr-3">{moneda(fila.total)}</td>
									<td class="py-2">{moneda(fila.ticketPromedio)}</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</article>
	</section>

	<section class="rounded-xl border bg-card p-5 shadow-sm">
		<div class="flex items-center justify-between gap-3">
			<div>
				<h2 class="text-lg font-semibold">Cierre resumido</h2>
				<p class="text-sm text-muted-foreground">Agrupado por día{data.puedeVerOtrosUsuarios ? ', usuario' : ''} y método de pago.</p>
			</div>
			<a class="text-sm font-medium text-primary hover:underline" href="/reportes/cierres">Ver cierres</a>
		</div>
		<div class="mt-4 overflow-x-auto">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b text-left text-muted-foreground">
						<th class="py-2 pr-3 font-medium">Día</th>
						{#if data.puedeVerOtrosUsuarios}<th class="py-2 pr-3 font-medium">Usuario</th>{/if}
						<th class="py-2 pr-3 font-medium">Método</th>
						<th class="py-2 pr-3 font-medium">Ventas</th>
						<th class="py-2 pr-3 font-medium">Total</th>
						<th class="py-2 font-medium">Efectivo / cambio</th>
					</tr>
				</thead>
				<tbody>
					{#if data.cierresDia.length === 0}
						<tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="py-6 text-center text-muted-foreground">No hay cierres para mostrar.</td></tr>
					{:else}
						{#each data.cierresDia.slice(0, 12) as fila}
							<tr class="border-b last:border-0">
								<td class="py-2 pr-3">{fila.dia}</td>
								{#if data.puedeVerOtrosUsuarios}<td class="py-2 pr-3">{fila.usuario ?? '—'}</td>{/if}
								<td class="py-2 pr-3">{fila.metodoPago}</td>
								<td class="py-2 pr-3">{numero(fila.cantidadVentas)}</td>
								<td class="py-2 pr-3">{moneda(fila.total)}</td>
								<td class="py-2 text-muted-foreground">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
