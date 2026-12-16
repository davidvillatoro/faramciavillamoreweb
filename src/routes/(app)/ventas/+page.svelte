<script lang="ts">
	import Eye from 'lucide-svelte/icons/eye'
	import ReceiptText from 'lucide-svelte/icons/receipt-text'
	import Search from 'lucide-svelte/icons/search'
	import type { PageData } from './$types'

	let { data }: { data: PageData } = $props()

	function formatoFecha(fecha: Date | string) {
		return new Date(fecha).toLocaleString('es-GT')
	}

	function formatoQuetzales(valor: number) {
		return `Q ${valor.toFixed(2)}`
	}

	function claseEstado(estado: string) {
		if (estado === 'ANULADA') return 'bg-red-100 text-red-700 border-red-200'
		if (estado === 'COMPLETADA') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
		if (estado === 'PENDIENTE') return 'bg-amber-100 text-amber-700 border-amber-200'
		return 'bg-sky-100 text-sky-700 border-sky-200'
	}

	function etiquetaEstado(estado: string) {
		if (estado === 'ANULADA') return 'Anulada'
		if (estado === 'COMPLETADA') return 'Completada'
		if (estado === 'PENDIENTE') return 'Pendiente'
		if (estado === 'FACTURADA') return 'Facturada'
		return estado
	}

	function etiquetaMetodo(metodo: string) {
		if (metodo === 'EFECTIVO') return 'Efectivo'
		if (metodo === 'TARJETA') return 'Tarjeta'
		if (metodo === 'TRANSFERENCIA') return 'Transferencia'
		if (metodo === 'MIXTO') return 'Mixto'
		if (metodo === 'CREDITO') return 'Crédito'
		return metodo
	}

	function urlPagina(pagina: number) {
		const params = new URLSearchParams()
		const f = data.filtros
		if (f.busqueda) params.set('q', f.busqueda)
		if (f.fechaInicio) params.set('fechaInicio', f.fechaInicio)
		if (f.fechaFin) params.set('fechaFin', f.fechaFin)
		if (f.numero) params.set('numero', f.numero)
		if (f.clienteId) params.set('clienteId', f.clienteId)
		if (f.usuarioId) params.set('usuarioId', f.usuarioId)
		if (f.metodoPago) params.set('metodoPago', f.metodoPago)
		if (f.estado) params.set('estado', f.estado)
		if (f.totalMin) params.set('totalMin', f.totalMin)
		if (f.totalMax) params.set('totalMax', f.totalMax)
		if (f.ordenarPor) params.set('ordenarPor', f.ordenarPor)
		if (f.direccion) params.set('direccion', f.direccion)
		params.set('pagina', String(pagina))
		return `/ventas?${params.toString()}`
	}
</script>

<svelte:head>
	<title>Ventas | Farmacia Villamore</title>
</svelte:head>

<div class="space-y-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<p class="text-sm font-medium text-primary">Historial</p>
			<h1 class="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground">
				<ReceiptText size={24} />
				Ventas
			</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				Consulta ventas, revisa detalles, reimprime recibos y gestiona anulaciones autorizadas.
			</p>
		</div>
		<div class="flex flex-wrap gap-3">
			<div class="rounded-xl border bg-card px-4 py-3 text-sm shadow-sm">
				<p class="text-muted-foreground">Resultados</p>
				<p class="text-lg font-semibold text-foreground">{data.total}</p>
			</div>
			<div class="rounded-xl border bg-card px-4 py-3 text-sm shadow-sm">
				<p class="text-muted-foreground">Total vendido</p>
				<p class="text-lg font-semibold text-foreground">{formatoQuetzales(data.sumaTotal)}</p>
			</div>
		</div>
	</div>

	{#if data.esAdmin}
	<section class="rounded-2xl border bg-card p-4 shadow-sm">
		<form method="GET" class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
			<label class="grid gap-1 text-sm xl:col-span-2">
				<span class="font-medium">Búsqueda</span>
				<div class="relative">
					<Search size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
					<input
						name="q"
						value={data.filtros.busqueda}
						placeholder="Número, cliente, NIT/nombre receptor, producto o lote"
						class="w-full rounded-lg border bg-background py-2 pl-9 pr-3 outline-none ring-primary/20 focus:ring-4"
					/>
				</div>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Número</span>
				<input name="numero" inputmode="numeric" value={data.filtros.numero} placeholder="Ej. 120" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4" />
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Estado</span>
				<select name="estado" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="">Todos</option>
					<option value="COMPLETADA" selected={data.filtros.estado === 'COMPLETADA'}>Completada</option>
					<option value="ANULADA" selected={data.filtros.estado === 'ANULADA'}>Anulada</option>
					<option value="PENDIENTE" selected={data.filtros.estado === 'PENDIENTE'}>Pendiente</option>
					<option value="FACTURADA" selected={data.filtros.estado === 'FACTURADA'}>Facturada</option>
				</select>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Fecha inicio</span>
				<input type="date" name="fechaInicio" value={data.filtros.fechaInicio} class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4" />
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Fecha fin</span>
				<input type="date" name="fechaFin" value={data.filtros.fechaFin} class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4" />
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Cliente</span>
				<select name="clienteId" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="">Todos</option>
					{#each data.clientes as cliente (cliente.id)}
						<option value={cliente.id} selected={data.filtros.clienteId === cliente.id}>{cliente.nombre}</option>
					{/each}
				</select>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Usuario</span>
				<select name="usuarioId" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="">Todos</option>
					{#each data.usuarios as usuario (usuario.id)}
						<option value={usuario.id} selected={data.filtros.usuarioId === usuario.id}>{usuario.nombre}</option>
					{/each}
				</select>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Método de pago</span>
				<select name="metodoPago" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="">Todos</option>
					<option value="EFECTIVO" selected={data.filtros.metodoPago === 'EFECTIVO'}>Efectivo</option>
					<option value="TARJETA" selected={data.filtros.metodoPago === 'TARJETA'}>Tarjeta</option>
					<option value="TRANSFERENCIA" selected={data.filtros.metodoPago === 'TRANSFERENCIA'}>Transferencia</option>
					<option value="MIXTO" selected={data.filtros.metodoPago === 'MIXTO'}>Mixto</option>
				</select>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Total mínimo</span>
				<input name="totalMin" inputmode="decimal" value={data.filtros.totalMin} placeholder="0.00" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4" />
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Total máximo</span>
				<input name="totalMax" inputmode="decimal" value={data.filtros.totalMax} placeholder="0.00" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4" />
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Ordenar por</span>
				<select name="ordenarPor" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="fecha" selected={data.filtros.ordenarPor === 'fecha'}>Fecha</option>
					<option value="numero" selected={data.filtros.ordenarPor === 'numero'}>Número</option>
					<option value="total" selected={data.filtros.ordenarPor === 'total'}>Total</option>
				</select>
			</label>

			<label class="grid gap-1 text-sm">
				<span class="font-medium">Dirección</span>
				<select name="direccion" class="rounded-lg border bg-background px-3 py-2 outline-none ring-primary/20 focus:ring-4">
					<option value="desc" selected={data.filtros.direccion === 'desc'}>Descendente</option>
					<option value="asc" selected={data.filtros.direccion === 'asc'}>Ascendente</option>
				</select>
			</label>

			<div class="flex items-end gap-2 xl:col-span-4">
				<button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 motion-safe:transition-opacity">
					Aplicar filtros
				</button>
				<a href="/ventas" class="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent motion-safe:transition-colors">
					Limpiar
				</a>
			</div>
		</form>
	</section>

	{:else}
	<section class="rounded-2xl border bg-card p-4 shadow-sm">
		<p class="text-sm text-muted-foreground">Mostrando solo tus ventas del día de hoy.</p>
	</section>
	{/if}
	<section class="overflow-hidden rounded-2xl border bg-card shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[980px] text-sm">
				<thead class="bg-muted/40 text-left text-muted-foreground">
					<tr>
						<th class="px-4 py-3 font-medium">No.</th>
						<th class="px-4 py-3 font-medium">Fecha</th>
						<th class="px-4 py-3 font-medium">Cliente / receptor</th>
						<th class="px-4 py-3 font-medium">Usuario</th>
						<th class="px-4 py-3 font-medium">Método</th>
						<th class="px-4 py-3 font-medium">Estado</th>
						<th class="px-4 py-3 font-medium text-right">Total</th>
						<th class="px-4 py-3 font-medium text-right">Acción</th>
					</tr>
				</thead>
				<tbody>
					{#if data.filas.length === 0}
						<tr>
							<td colspan="8" class="px-4 py-12 text-center text-muted-foreground">
								<p class="font-medium text-foreground">No se encontraron ventas</p>
								<p class="mt-1 text-sm">Prueba ajustando filtros o limpiando la búsqueda.</p>
							</td>
						</tr>
					{:else}
						{#each data.filas as venta (venta.id)}
							<tr class="border-t align-top hover:bg-muted/20 motion-safe:transition-colors">
								<td class="px-4 py-3 font-medium text-foreground">#{venta.numero}</td>
								<td class="px-4 py-3 text-muted-foreground">{formatoFecha(venta.fecha)}</td>
								<td class="px-4 py-3">
									<p class="font-medium text-foreground">{venta.cliente ?? venta.nombreReceptor ?? 'Consumidor final'}</p>
									<p class="text-xs text-muted-foreground">NIT: {venta.nitReceptor ?? 'CF'}</p>
								</td>
								<td class="px-4 py-3 text-muted-foreground">{venta.usuario}</td>
								<td class="px-4 py-3">
									<span class="inline-flex rounded-full border bg-background px-2.5 py-1 text-xs font-medium">
										{etiquetaMetodo(venta.metodoPago)}
									</span>
								</td>
								<td class="px-4 py-3">
									<span class={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${claseEstado(venta.estado)}`}>
										{etiquetaEstado(venta.estado)}
									</span>
								</td>
								<td class="px-4 py-3 text-right font-semibold text-foreground">{formatoQuetzales(venta.total)}</td>
								<td class="px-4 py-3 text-right">
									<a
										href={`/ventas/${venta.id}`}
										class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent motion-safe:transition-colors"
									>
										<Eye size={14} />
										Ver detalle
									</a>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>

		{#if data.totalPaginas > 1}
			<div class="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
				<p class="text-muted-foreground">
					Página {data.pagina} de {data.totalPaginas} · {data.total} resultado(s)
				</p>
				<div class="flex items-center gap-2">
					<a
						href={urlPagina(Math.max(1, data.pagina - 1))}
						aria-disabled={data.pagina <= 1}
						class="rounded-lg border px-3 py-1.5 hover:bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-50 motion-safe:transition-colors"
					>
						Anterior
					</a>
					<a
						href={urlPagina(Math.min(data.totalPaginas, data.pagina + 1))}
						aria-disabled={data.pagina >= data.totalPaginas}
						class="rounded-lg border px-3 py-1.5 hover:bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-50 motion-safe:transition-colors"
					>
						Siguiente
					</a>
				</div>
			</div>
		{/if}
	</section>
</div>

