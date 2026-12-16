<script lang="ts">
  import { enhance } from '$app/forms'
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  import ChevronDown from 'lucide-svelte/icons/chevron-down'
  import Minus from 'lucide-svelte/icons/minus'
  import Plus from 'lucide-svelte/icons/plus'
  import Search from 'lucide-svelte/icons/search'
  import ShoppingCart from 'lucide-svelte/icons/shopping-cart'
  import Trash2 from 'lucide-svelte/icons/trash-2'
  import UserRound from 'lucide-svelte/icons/user-round'
  import ClientePicker from '#lib/components/pos/ClientePicker.svelte'
  import CobroModal from '#lib/components/pos/CobroModal.svelte'
  import { crearCarrito } from '#lib/components/pos/carrito.svelte.js'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PresentacionPOS, ProductoPOS } from '#lib/server/pos.js'
  import type { ActionData, PageData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()

  const carrito = crearCarrito()
  let cobroAbierto = $state(false)
  let procesandoVenta = $state(false)
  let metodoPago = $state<'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO'>('EFECTIVO')
  let efectivoRecibido = $state<number | null>(null)
  let pagosMixtos = $state<{ metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'; monto: number }[]>([])
  let clienteId = $state<string | null>(null)
  let nitReceptor = $state('')
  let nombreReceptor = $state('')
  let direccionReceptor = $state('')
  let formularioVenta: HTMLFormElement | null = $state(null)
  let payloadVenta = $state('')
  let panelClienteAbierto = $state(false)
  let terminoBusquedaPos = $state('')
  let sugerenciasAbiertas = $state(false)
  let temporizadorBusqueda: ReturnType<typeof setTimeout> | undefined

  $effect(() => {
    terminoBusquedaPos = data.busqueda
  })

  function buscarEnPos(termino: string): void {
    clearTimeout(temporizadorBusqueda)
    temporizadorBusqueda = setTimeout(async () => {
      const valor = termino.trim()
      const actual = (page.url.searchParams.get('q') ?? '').trim()
      if (valor === actual) return
      const url = new URL(page.url.href)
      if (valor === '') url.searchParams.delete('q')
      else url.searchParams.set('q', valor)
      url.searchParams.delete('pagina')
      await goto(`${url.pathname}${url.search}`, { replace: true, reset: false })
    }, 300)
  }

  function alBuscarPos(evento: Event): void {
    terminoBusquedaPos = (evento.currentTarget as HTMLInputElement).value
    sugerenciasAbiertas = true
    buscarEnPos(terminoBusquedaPos)
  }

  function limpiarBusquedaPos(): void {
    clearTimeout(temporizadorBusqueda)
    terminoBusquedaPos = ''
    sugerenciasAbiertas = false
    const url = new URL(page.url.href)
    url.searchParams.delete('q')
    url.searchParams.delete('pagina')
    void goto(`${url.pathname}${url.search}`, { replace: true, reset: false })
  }

  function seleccionarSugerencia(producto: ProductoPOS, presentacion: PresentacionPOS): void {
    agregarAlCarrito(producto, presentacion)
    sugerenciasAbiertas = false
  }

  const clienteSeleccionado = $derived(data.clientes.find((cliente) => cliente.id === clienteId) ?? null)
  const filasProductos = $derived(
    data.productos.flatMap((producto) =>
      producto.presentaciones.map((presentacion) => ({ producto, presentacion })),
    ),
  )
  const textoResultados = $derived(
    data.busqueda
      ? `${filasProductos.length} presentación(es) para "${data.busqueda}"`
      : `${filasProductos.length} presentación(es) disponibles`,
  )

  function estaVencido(producto: ProductoPOS, presentacion: PresentacionPOS): boolean {
    return !producto.esServicio && presentacion.stockDisponible <= 0 && presentacion.stockVencido > 0
  }

  function estaAgotado(producto: ProductoPOS, presentacion: PresentacionPOS): boolean {
    return !producto.esServicio && presentacion.stockDisponible <= 0
  }

  function agregarAlCarrito(producto: ProductoPOS, presentacion: PresentacionPOS): void {
    if (estaVencido(producto, presentacion)) {
      mostrarToast(`El producto "${formatearTextoVisible(producto.nombre)}" ya está vencido y no se puede vender.`, 'error')
      return
    }

    if (estaAgotado(producto, presentacion)) {
      mostrarToast('Este producto está agotado y no se puede agregar al carrito.', 'error')
      return
    }

    const agregado = carrito.agregarItem({
      productoId: producto.id,
      presentacionId: presentacion.id,
      nombreProducto: formatearTextoVisible(producto.nombre),
      nombrePresentacion: `${formatearTextoVisible(presentacion.tipoPresentacion)} (${presentacion.abreviaturaUnidadMedida})`,
      codigoBarras: presentacion.codigoBarras,
      esServicio: producto.esServicio,
      requiereReceta: producto.requiereReceta,
      controlEspecial: producto.controlEspecial,
      cantidad: 1,
      precioUnit: presentacion.precioVenta,
      descuento: 0,
      stockDisponible: presentacion.stockDisponible,
    })

    if (!agregado) {
      mostrarToast('No hay más stock disponible para este producto.', 'error')
    }
  }

  function abrirCobro(): void {
    if ((carrito.cantidadLineas === 0)) {
      mostrarToast('Agrega al menos un producto al carrito.', 'error')
      return
    }
    cobroAbierto = true
  }

  function confirmarCobro(): void {
    const incluyeEfectivo =
      metodoPago === 'EFECTIVO' || (metodoPago === 'MIXTO' && pagosMixtos.some((pago) => pago.metodoPago === 'EFECTIVO'))

    const payload = {
      clienteId: clienteId || undefined,
      nitReceptor: nitReceptor || undefined,
      nombreReceptor: nombreReceptor || undefined,
      direccionReceptor: direccionReceptor || undefined,
      descuento: carrito.totales.descuento,
      metodoPago,
      efectivoRecibido: incluyeEfectivo ? (efectivoRecibido ?? undefined) : undefined,
      pagos: metodoPago === 'MIXTO' ? pagosMixtos : undefined,
      items: carrito.items.map((item) => ({
        presentacionId: item.presentacionId,
        cantidad: item.cantidad,
        precioUnit: item.precioUnit,
        descuento: item.descuento,
      })),
    }

    payloadVenta = JSON.stringify(payload)
    cobroAbierto = false
    queueMicrotask(() => formularioVenta?.requestSubmit())
  }


  function alCambiarPrecio(lineaId: string, valor: string): void {
    const precio = Number.parseFloat(valor)
    if (Number.isNaN(precio)) return
    carrito.actualizarItem(lineaId, { precioUnit: precio })
  }

  function textoStock(producto: ProductoPOS, presentacion: PresentacionPOS): string {
    if (producto.esServicio) return 'Sin control'
    if (estaVencido(producto, presentacion)) return 'Lote vencido'
    if (presentacion.stockDisponible <= 0) return 'Agotado'
    return `${presentacion.stockDisponible} disp.`
  }

  function claseStock(producto: ProductoPOS, presentacion: PresentacionPOS): string {
    if (producto.esServicio) return 'bg-muted text-muted-foreground'
    if (estaVencido(producto, presentacion)) return 'bg-amber-100 text-amber-800'
    if (presentacion.stockDisponible <= 0) return 'bg-destructive/10 text-destructive'
    if (presentacion.stockDisponible <= presentacion.stockMinimo) return 'bg-amber-100 text-amber-800'
    return 'bg-emerald-100 text-emerald-800'
  }
</script>

<svelte:head>
  <title>Punto de venta</title>
</svelte:head>

<div class="flex h-full flex-col gap-4 p-4 lg:p-6">
  <section class="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
    <div class="space-y-1">
      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">Venta rápida</p>
      <h1 class="text-3xl font-bold tracking-tight">Punto de venta</h1>
      <p class="text-sm text-muted-foreground">
        Busca productos, arma el carrito y cobra con el método que necesites.
      </p>
    </div>

    <div class="flex w-full flex-col gap-2 sm:flex-row xl:w-auto xl:items-center">
            <div class="relative w-full xl:w-[420px]">
        <label class="relative block w-full">
          <Search size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            value={terminoBusquedaPos}
            oninput={alBuscarPos}
            onfocus={() => (sugerenciasAbiertas = true)}
            placeholder="Buscar producto"
            autocomplete="off"
            class="w-full rounded-xl border bg-card py-2.5 pl-9 pr-9 text-sm shadow-sm outline-none ring-ring transition focus-visible:ring-2"
          />
          {#if terminoBusquedaPos !== ''}
            <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent" onclick={limpiarBusquedaPos} aria-label="Limpiar b�squeda">
              �
            </button>
          {/if}
        </label>

        {#if sugerenciasAbiertas && terminoBusquedaPos.trim() !== ''}
          <div class="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-xl border bg-card shadow-lg">
            {#if filasProductos.length === 0}
              <p class="px-3 py-3 text-sm text-muted-foreground">No se encontraron productos.</p>
            {:else}
              {#each filasProductos.slice(0, 8) as fila (`${fila.producto.id}-${fila.presentacion.id}`)}
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition hover:bg-accent"
                  onclick={() => seleccionarSugerencia(fila.producto, fila.presentacion)}
                >
                  <div class="min-w-0">
                    <p class="truncate font-medium">{formatearTextoVisible(fila.producto.nombre)}</p>
                    <p class="truncate text-xs text-muted-foreground">
                      {formatearTextoVisible(fila.presentacion.tipoPresentacion)} � {fila.presentacion.abreviaturaUnidadMedida}
                      {#if fila.producto.codigo} � {fila.producto.codigo}{/if}
                    </p>
                  </div>
                  <span class="shrink-0 text-xs font-semibold">Q {fila.presentacion.precioVenta.toFixed(2)}</span>
                </button>
              {/each}
            {/if}
          </div>
        {/if}
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-xl border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-accent"
        onclick={() => (panelClienteAbierto = !panelClienteAbierto)}
        aria-expanded={panelClienteAbierto}
        aria-controls="panel-cliente-receptor"
      >
        <UserRound size={16} />
        <span class="max-w-[180px] truncate">{clienteSeleccionado ? clienteSeleccionado.nombre : 'Seleccionar cliente'}</span>
        <ChevronDown size={16} class={`text-muted-foreground transition-transform ${panelClienteAbierto ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </section>

  {#if panelClienteAbierto}
    <section id="panel-cliente-receptor" class="rounded-2xl border bg-card p-4 text-card-foreground shadow-sm">
      <div class="mb-3 flex items-center gap-2">
        <span class="rounded-lg bg-accent p-2 text-accent-foreground" aria-hidden="true">
          <UserRound size={16} />
        </span>
        <div>
          <h2 class="font-semibold">Cliente y receptor</h2>
          <p class="text-xs text-muted-foreground">Opcional. Si no eliges cliente, la venta queda como consumidor final.</p>
        </div>
      </div>
      <ClientePicker
        clientes={data.clientes}
        bind:clienteId
        bind:nitReceptor
        bind:nombreReceptor
        bind:direccionReceptor
      />
    </section>
  {/if}

  {#if form?.error}
    <div class="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
      {form.error}
    </div>
  {/if}

  <div class="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(420px,1fr)] xl:items-start">
    <section class="min-h-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div class="flex items-center justify-between gap-3 border-b px-4 py-4">
        <div>
          <h2 class="text-lg font-semibold">Resultados</h2>
          <p class="text-sm text-muted-foreground">{textoResultados}</p>
        </div>
        <span class="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          {filasProductos.length}
        </span>
      </div>

      {#if filasProductos.length === 0}
        <div class="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center text-muted-foreground">
          <Search size={28} class="opacity-50" />
          <p class="font-medium text-foreground">No se encontraron productos</p>
          <p class="text-sm">Prueba con otro nombre, código de barras o categoría.</p>
        </div>
      {:else}
        <div class="overflow-auto">
          <table class="w-full min-w-[760px] text-left text-sm">
            <thead class="sticky top-0 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th class="px-4 py-3 font-semibold">Producto</th>
                <th class="px-4 py-3 font-semibold">Presentación</th>
                <th class="px-4 py-3 font-semibold">Stock</th>
                <th class="px-4 py-3 font-semibold text-right">Precio</th>
                <th class="px-4 py-3 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              {#each filasProductos as fila (`${fila.producto.id}-${fila.presentacion.id}`)}
                <tr class={`align-middle transition-colors hover:bg-muted/20 ${estaVencido(fila.producto, fila.presentacion) ? 'bg-amber-50' : ''}`}>
                  <td class="px-4 py-3 min-w-[220px]">
                    <div class="flex flex-col gap-1">
                      <div class="flex flex-wrap items-start gap-x-2 gap-y-1">
                        <span class="whitespace-normal break-words font-medium leading-snug text-foreground">{formatearTextoVisible(fila.producto.nombre)}</span>
                        {#if fila.producto.requiereReceta}
                          <span class="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Receta</span>
                        {/if}
                        {#if fila.producto.controlEspecial}
                          <span class="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">Control</span>
                        {/if}
                      </div>
                      <span class="whitespace-normal break-words text-xs text-muted-foreground">
                        {[formatearTextoVisible(fila.producto.categoriaNombre), formatearTextoVisible(fila.producto.componentes[0])].filter(Boolean).join(' · ') || 'Sin categoría'}
                      </span>
                      {#if fila.producto.componentes[1]}
                        <span class="whitespace-normal break-words text-xs text-muted-foreground">{formatearTextoVisible(fila.producto.componentes[1])}</span>
                      {/if}
                    </div>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground">
                        {fila.presentacion.abreviaturaTipoPresentacion}
                      </span>
                      <span class="text-muted-foreground">
                        {formatearTextoVisible(fila.presentacion.tipoPresentacion)} · {fila.presentacion.abreviaturaUnidadMedida}
                      </span>
                    </div>
                  </td>
                  <td class="px-4 py-3">
                    <span class={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${claseStock(fila.producto, fila.presentacion)}`}>
                      {textoStock(fila.producto, fila.presentacion)}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                    Q {fila.presentacion.precioVenta.toFixed(2)}
                  </td>
                  <td class="px-4 py-3 text-right">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      onclick={() => agregarAlCarrito(fila.producto, fila.presentacion)}
                      aria-label={`Agregar ${formatearTextoVisible(fila.producto.nombre)} ${formatearTextoVisible(fila.presentacion.tipoPresentacion)}`}
                      disabled={estaAgotado(fila.producto, fila.presentacion)}
                    >
                      <Plus size={15} />
                      {estaVencido(fila.producto, fila.presentacion) ? 'Lote vencido' : estaAgotado(fila.producto, fila.presentacion) ? 'Agotado' : 'Agregar'}
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </section>

    <aside class="flex flex-col gap-4">
      <div class="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div class="flex items-center justify-between gap-3 border-b px-4 py-4">
          <div class="flex items-center gap-3">
            <div class="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShoppingCart size={20} />
            </div>
            <div>
              <h2 class="text-lg font-semibold">Carrito actual</h2>
              <p class="text-sm text-muted-foreground">
                {carrito.cantidadLineas} {carrito.cantidadLineas === 1 ? 'línea' : 'líneas'} · {carrito.cantidadUnidades} {carrito.cantidadUnidades === 1 ? 'unidad' : 'unidades'}
              </p>
            </div>
          </div>

          {#if !(carrito.cantidadLineas === 0)}
            <button
              type="button"
              class="rounded-lg border px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
              onclick={() => carrito.vaciar()}
            >
              Vaciar
            </button>
          {/if}
        </div>

        <div>
          {#if (carrito.cantidadLineas === 0)}
            <div class="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-10 text-center text-muted-foreground">
              <ShoppingCart size={34} class="opacity-40" />
              <p class="font-medium text-foreground">El carrito está vacío</p>
              <p class="text-sm">Agrega un producto de la tabla para iniciar la venta.</p>
            </div>
          {:else}
            <ul class="divide-y">
              {#each carrito.items as item (item.lineaId)}
                {@const sinStockDisponible = !item.esServicio && item.cantidad >= item.stockDisponible}
                <li class="p-4">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <p class="truncate font-medium text-foreground">{item.nombreProducto}</p>
                      <p class="truncate text-sm text-muted-foreground">
                        {item.nombrePresentacion} · {item.codigoBarras ?? 'Sin código'}
                      </p>
                    </div>
                    <button
                      type="button"
                      class="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      onclick={() => carrito.remover(item.lineaId)}
                      aria-label="Quitar del carrito"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)_120px]">
                    <div class="text-xs text-muted-foreground">
                      Cantidad
                      <div class={`mt-1 inline-flex w-full items-center justify-between rounded-lg border bg-background ${sinStockDisponible ? 'border-destructive/60 bg-destructive/5 text-destructive' : ''}`}>
                        <button
                          type="button"
                          class="rounded-l-lg px-3 py-2 text-foreground transition hover:bg-accent"
                          onclick={() => carrito.disminuir(item.lineaId)}
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={14} />
                        </button>
                        <span class={`min-w-10 px-2 py-2 text-center text-sm font-semibold tabular-nums ${sinStockDisponible ? 'text-destructive' : 'text-foreground'}`}>
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          class="rounded-r-lg px-3 py-2 text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                          onclick={() => {
                            const aumento = carrito.aumentar(item.lineaId)
                            if (!aumento && !item.esServicio) {
                              mostrarToast('No hay más stock disponible para este producto.', 'error')
                            }
                          }}
                          aria-label="Aumentar cantidad"
                          disabled={sinStockDisponible}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      {#if !item.esServicio}
                        <p class={`mt-1 text-[11px] ${sinStockDisponible ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
                          {sinStockDisponible ? `Stock máximo: ${item.stockDisponible}` : `Disponible: ${item.stockDisponible}`}
                        </p>
                      {/if}
                    </div>

                    <label class="block text-xs text-muted-foreground">
                      Precio
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputmode="decimal"
                        class="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-70"
                        value={item.precioUnit}
                        disabled={!data.puedeEditarPrecio}
                        oninput={(evento) => alCambiarPrecio(item.lineaId, evento.currentTarget.value)}
                      />
                    </label>

                    <div class="text-xs text-muted-foreground">
                      Subtotal
                      <p class="mt-1 rounded-lg bg-primary/5 px-3 py-2 text-sm font-semibold tabular-nums text-foreground">
                        Q {item.subtotal.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </li>
              {/each}
            </ul>
          {/if}
        </div>

        <div class="border-t bg-muted/20 px-4 py-4">
          <div class="space-y-2 text-sm">
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span class="tabular-nums">Q {carrito.totales.subtotal.toFixed(2)}</span>
            </div>
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Descuento</span>
              <span class="tabular-nums">Q {carrito.totales.descuento.toFixed(2)}</span>
            </div>
            <div class="flex items-center justify-between text-muted-foreground">
              <span>Impuesto</span>
              <span class="tabular-nums">Q 0.00</span>
            </div>
            <div class="flex items-center justify-between border-t pt-3 text-base font-semibold text-foreground">
              <span>Total</span>
              <span class="tabular-nums">Q {carrito.totales.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-4 text-base font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={(carrito.cantidadLineas === 0) || procesandoVenta}
        onclick={abrirCobro}
      >
        <ShoppingCart size={18} />
        Cobrar Q {carrito.totales.total.toFixed(2)}
      </button>
    </aside>
  </div>
</div>

<CobroModal
  abierto={cobroAbierto}
  total={carrito.totales.total}
  procesando={procesandoVenta}
  bind:metodoPago
  bind:efectivoRecibido
  bind:pagosMixtos
  alCerrar={() => (cobroAbierto = false)}
  alConfirmar={confirmarCobro}
/>

<form
  method="POST"
  action="?/crear"
  class="hidden"
  bind:this={formularioVenta}
  use:enhance={() => {
    procesandoVenta = true
    return async ({ result, update }) => {
      procesandoVenta = false

      if (result.type === 'success') {
        const exito = result.data?.exito
        const ventaId = result.data?.ventaId
        carrito.vaciar()
        clienteId = null
        nitReceptor = ''
        nombreReceptor = ''
        direccionReceptor = ''
        metodoPago = 'EFECTIVO'
        efectivoRecibido = null
        pagosMixtos = []

        if (typeof exito === 'string') {
          mostrarToast(ventaId ? `${exito} (ID: ${ventaId})` : exito, 'exito')
        } else {
          mostrarToast('Venta creada correctamente.', 'exito')
        }
      }

      if (result.type === 'failure') {
        const error = result.data?.error
        if (typeof error === 'string' && error.trim() !== '') {
          const mensaje = error.toLowerCase().startsWith('venta no fue creada')
            ? error
            : `Venta no fue creada: ${error}`
          mostrarToast(mensaje, 'error')
        } else {
          mostrarToast('Venta no fue creada: ocurrió un error inesperado.', 'error')
        }
      }

      await update()
    }
  }}
>
  <input type="hidden" name="payload" value={payloadVenta} />
</form>



