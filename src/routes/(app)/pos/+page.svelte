<script lang="ts">
  import { onMount } from 'svelte';
  import { enhance } from '$app/forms';
  import { goto } from '$app/navigation';
  import { navigating, page } from '$app/state';
  import ChevronDown from 'lucide-svelte/icons/chevron-down';
  import Minus from 'lucide-svelte/icons/minus';
  import Plus from 'lucide-svelte/icons/plus';
  import Search from 'lucide-svelte/icons/search';
  import ShoppingCart from 'lucide-svelte/icons/shopping-cart';
  import Trash2 from 'lucide-svelte/icons/trash-2';
  import UserRound from 'lucide-svelte/icons/user-round';
  import X from 'lucide-svelte/icons/x';
  import ClientePicker from '#lib/components/pos/ClientePicker.svelte';
  import CobroModal from '#lib/components/pos/CobroModal.svelte';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import FormularioModal from '#lib/components/FormularioModal.svelte';
  import { crearCarrito } from '#lib/components/pos/carrito.svelte.js';
  import { mostrarToast } from '#lib/toast.svelte.js';
  import { formatearTextoVisible } from '#lib/texto.js';
  import type { PresentacionPOS, ProductoPOS } from '#lib/server/pos.js';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  const carrito = crearCarrito();
  let cobroAbierto = $state(false);
  let procesandoVenta = $state(false);
  let metodoPago = $state<'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO'>('EFECTIVO');
  let efectivoRecibido = $state<number | null>(null);
  let pagosMixtos = $state<{ metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'; monto: number }[]>([]);
  let clienteId = $state<string | null>(null);
  let nitReceptor = $state('');
  let nombreReceptor = $state('');
  let direccionReceptor = $state('');
  let formularioVenta: HTMLFormElement | null = $state(null);
  let payloadVenta = $state('');
  let panelClienteAbierto = $state(false);
  let terminoBusquedaPos = $state('');
  let sugerenciasAbiertas = $state(false);
  let temporizadorBusqueda: ReturnType<typeof setTimeout> | undefined;
  let entradaBusqueda: HTMLInputElement | null = $state(null);

  onMount(() => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      entradaBusqueda?.focus();
    }
  });

  $effect(() => {
    terminoBusquedaPos = data.busqueda;
  });

  let navegandoBusqueda = $derived(
    navigating.to?.url.pathname === '/pos' &&
      navigating.from?.url.pathname === '/pos' &&
      (navigating.to?.url.searchParams.get('q') ?? '') !==
        (navigating.from?.url.searchParams.get('q') ?? ''),
  );

  function buscarEnPos(termino: string): void {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(async () => {
      const valor = termino.trim();
      const actual = (page.url.searchParams.get('q') ?? '').trim();
      if (valor === actual) return;
      const url = new URL(page.url.href);
      if (valor === '') url.searchParams.delete('q');
      else url.searchParams.set('q', valor);
      url.searchParams.delete('pagina');
      await goto(`${url.pathname}${url.search}`, { replace: true, reset: false });
    }, 300);
  }

  function alBuscarPos(): void {
    sugerenciasAbiertas = true;
    buscarEnPos(terminoBusquedaPos);
  }

  function limpiarBusquedaPos(): void {
    clearTimeout(temporizadorBusqueda);
    terminoBusquedaPos = '';
    sugerenciasAbiertas = false;
    const url = new URL(page.url.href);
    url.searchParams.delete('q');
    url.searchParams.delete('pagina');
    void goto(`${url.pathname}${url.search}`, { replace: true, reset: false });
  }

  function seleccionarSugerencia(producto: ProductoPOS, presentacion: PresentacionPOS): void {
    agregarAlCarrito(producto, presentacion);
    sugerenciasAbiertas = false;
  }

  function agregarPrimeraSugerencia(): void {
    if (filasProductos.length === 0) return;
    const primeraDisponible = filasProductos.find(
      (fila) => !estaVencido(fila.producto, fila.presentacion) && !estaAgotado(fila.producto, fila.presentacion),
    );
    const fila = primeraDisponible ?? filasProductos[0];
    seleccionarSugerencia(fila.producto, fila.presentacion);
    entradaBusqueda?.focus();
  }

  function alTeclearBuscador(evento: KeyboardEvent): void {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      if (sugerenciasAbiertas && terminoBusquedaPos.trim() !== '') {
        agregarPrimeraSugerencia();
      }
    } else if (evento.key === 'Escape') {
      if (sugerenciasAbiertas) {
        sugerenciasAbiertas = false;
      } else if (terminoBusquedaPos !== '') {
        limpiarBusquedaPos();
      }
    }
  }

  function alTeclearAtajo(evento: KeyboardEvent): void {
    if (cobroAbierto || panelClienteAbierto) return;

    if (evento.key === 'F2') {
      evento.preventDefault();
      entradaBusqueda?.focus();
      entradaBusqueda?.select();
    } else if (evento.key === 'F9') {
      evento.preventDefault();
      abrirCobro();
    }
  }

  const clienteSeleccionado = $derived(data.clientes.find((cliente) => cliente.id === clienteId) ?? null);
  const filasProductos = $derived(
    data.productos.flatMap((producto) =>
      producto.presentaciones.map((presentacion) => ({ producto, presentacion })),
    ),
  );
  const textoResultados = $derived(
    data.busqueda
      ? `${filasProductos.length} presentación(es) para "${data.busqueda}"`
      : `${filasProductos.length} presentación(es) disponibles`,
  );

  function estaVencido(producto: ProductoPOS, presentacion: PresentacionPOS): boolean {
    return !producto.esServicio && presentacion.stockDisponible <= 0 && presentacion.stockVencido > 0;
  }

  function estaAgotado(producto: ProductoPOS, presentacion: PresentacionPOS): boolean {
    return !producto.esServicio && presentacion.stockDisponible <= 0;
  }

  function agregarAlCarrito(producto: ProductoPOS, presentacion: PresentacionPOS): void {
    if (estaVencido(producto, presentacion)) {
      mostrarToast(`El producto "${formatearTextoVisible(producto.nombre)}" ya está vencido y no se puede vender.`, 'error');
      return;
    }

    if (estaAgotado(producto, presentacion)) {
      mostrarToast('Este producto está agotado y no se puede agregar al carrito.', 'error');
      return;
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
    });

    if (!agregado) {
      mostrarToast('No hay más stock disponible para este producto.', 'error');
    }
  }

  function abrirCobro(): void {
    if (carrito.cantidadLineas === 0) {
      mostrarToast('Agrega al menos un producto al carrito.', 'error');
      return;
    }
    cobroAbierto = true;
  }

  function confirmarCobro(): void {
    const incluyeEfectivo =
      metodoPago === 'EFECTIVO' || (metodoPago === 'MIXTO' && pagosMixtos.some((pago) => pago.metodoPago === 'EFECTIVO'));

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
    };

    payloadVenta = JSON.stringify(payload);
    cobroAbierto = false;
    queueMicrotask(() => formularioVenta?.requestSubmit());
  }

  function alCambiarPrecio(lineaId: string, valor: string): void {
    const precio = Number.parseFloat(valor);
    if (Number.isNaN(precio)) return;
    carrito.actualizarItem(lineaId, { precioUnit: precio });
  }

  function estadoStock(
    producto: ProductoPOS,
    presentacion: PresentacionPOS,
  ): { texto: string; tono: 'neutro' | 'exito' | 'aviso' | 'peligro' } {
    if (producto.esServicio) return { texto: 'Sin control', tono: 'neutro' };
    if (estaVencido(producto, presentacion)) return { texto: 'Lote vencido', tono: 'peligro' };
    if (presentacion.stockDisponible <= 0) return { texto: 'Agotado', tono: 'peligro' };
    if (presentacion.stockDisponible <= presentacion.stockMinimo) {
      return { texto: `${presentacion.stockDisponible} disp.`, tono: 'aviso' };
    }
    return { texto: `${presentacion.stockDisponible} disp.`, tono: 'exito' };
  }

  const anchosEsqueleto = ['58%', '44%', '34%', '30%', '26%'];
</script>

<svelte:head>
  <title>Punto de venta | VillaMore</title>
</svelte:head>

<svelte:window onkeydown={alTeclearAtajo} />

{#snippet pieCliente()}
  <button type="button" class="boton boton-primario" onclick={() => (panelClienteAbierto = false)}>
    Listo
  </button>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col gap-4 p-4 lg:gap-5 lg:p-6">
  <section class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
    <div>
      <h1 class="titulo-pagina">Punto de venta</h1>
      <p class="subtitulo-pagina mt-1.5">
        Busca productos, arma el carrito y cobra con el método que necesites.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <span class="hidden items-center gap-1.5 text-xs text-muted-foreground xl:inline-flex">
        <kbd class="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-muted-foreground">F2</kbd>
        Buscar
        <kbd class="ml-2 rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-muted-foreground">Enter</kbd>
        Agregar
        <kbd class="ml-2 rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-muted-foreground">F9</kbd>
        Cobrar
      </span>
      <button
        type="button"
        class="boton boton-secundario"
        onclick={() => (panelClienteAbierto = true)}
        aria-haspopup="dialog"
      >
        <UserRound size={16} strokeWidth={1.8} />
        <span class="max-w-[190px] truncate">
          {clienteSeleccionado ? clienteSeleccionado.nombre : 'Cliente y receptor'}
        </span>
        <ChevronDown size={15} strokeWidth={1.8} class="text-muted-foreground" />
      </button>
    </div>
  </section>

  {#if form?.error}
    <div
      class="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 text-sm text-destructive"
      role="alert"
    >
      <span class="font-medium">{form.error}</span>
    </div>
  {/if}

  <div class="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(360px,0.9fr)] xl:items-start xl:gap-5">
    <div class="flex min-w-0 flex-col gap-4">
      <div class="relative z-20">
        <div
          class="tarjeta flex items-center gap-3 px-4 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/15"
          onfocusout={(evento) => {
            const siguiente = evento.relatedTarget;
            if (!(siguiente instanceof Node) || !evento.currentTarget.contains(siguiente)) {
              sugerenciasAbiertas = false;
            }
          }}
        >
          <Search size={20} strokeWidth={1.9} class="shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            bind:this={entradaBusqueda}
            bind:value={terminoBusquedaPos}
            oninput={alBuscarPos}
            onfocus={() => (sugerenciasAbiertas = true)}
            onkeydown={alTeclearBuscador}
            type="search"
            name="q"
            placeholder="Buscar producto por nombre, código o código de barras..."
            autocomplete="off"
            class="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            aria-label="Buscar producto"
            aria-expanded={sugerenciasAbiertas && terminoBusquedaPos.trim() !== ''}
            aria-controls="sugerencias-pos"
            role="combobox"
            aria-autocomplete="list"
          />
          {#if terminoBusquedaPos !== ''}
            <button
              type="button"
              class="boton boton-fantasma boton-icono boton-sm shrink-0"
              onclick={() => {
                limpiarBusquedaPos();
                entradaBusqueda?.focus();
              }}
              aria-label="Limpiar búsqueda"
              title="Limpiar búsqueda"
            >
              <X size={16} strokeWidth={1.9} />
            </button>
          {:else}
            <kbd
              class="hidden shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold text-muted-foreground sm:block"
            >
              F2
            </kbd>
          {/if}
        </div>

        {#if sugerenciasAbiertas && terminoBusquedaPos.trim() !== ''}
          <div
            id="sugerencias-pos"
            class="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 max-h-80 overflow-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--shadow-popover)]"
          >
            {#if navegandoBusqueda}
              <div class="space-y-1 p-1">
                {#each Array(3) as _, indice (indice)}
                  <div class="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5">
                    <div class="flex-1 space-y-2">
                      <span class="esqueleto block h-3.5 w-1/2"></span>
                      <span class="esqueleto block h-3 w-2/3"></span>
                    </div>
                    <span class="esqueleto block h-3.5 w-16"></span>
                  </div>
                {/each}
              </div>
            {:else if filasProductos.length === 0}
              <p class="px-3 py-4 text-sm text-muted-foreground">No se encontraron productos.</p>
            {:else}
              {#each filasProductos.slice(0, 8) as fila, indice (`${fila.producto.id}-${fila.presentacion.id}`)}
                {@const stock = estadoStock(fila.producto, fila.presentacion)}
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  onclick={() => seleccionarSugerencia(fila.producto, fila.presentacion)}
                >
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-foreground">
                      {formatearTextoVisible(fila.producto.nombre)}
                    </p>
                    <p class="mt-0.5 truncate text-xs text-muted-foreground">
                      {formatearTextoVisible(fila.presentacion.tipoPresentacion)} · {fila.presentacion.abreviaturaUnidadMedida}
                      {#if fila.producto.codigo} · {fila.producto.codigo}{/if}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-2.5">
                    <EtiquetaEstado tono={stock.tono} clase="hidden sm:inline-flex">{stock.texto}</EtiquetaEstado>
                    <span class="text-sm font-semibold text-foreground tabular-nums">
                      Q {fila.presentacion.precioVenta.toFixed(2)}
                    </span>
                  </div>
                </button>
              {/each}
            {/if}
          </div>
        {/if}
      </div>

      <section class="tarjeta overflow-hidden" aria-busy={navegandoBusqueda ? 'true' : undefined}>
        <div class="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div class="min-w-0">
            <h2 class="seccion-titulo">Resultados</h2>
            <p class="mt-0.5 truncate text-sm text-muted-foreground">{textoResultados}</p>
          </div>
          <span class="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground tabular-nums">
            {filasProductos.length}
          </span>
        </div>

        {#if navegandoBusqueda}
          <div class="overflow-x-auto">
            <table class="w-full min-w-[760px] text-left text-sm">
              <thead class="bg-muted/60 text-[0.6875rem] tracking-[0.06em] text-muted-foreground uppercase">
                <tr>
                  <th class="px-4 py-3 font-semibold">Producto</th>
                  <th class="px-4 py-3 font-semibold">Presentación</th>
                  <th class="px-4 py-3 font-semibold">Stock</th>
                  <th class="px-4 py-3 text-right font-semibold">Precio</th>
                  <th class="px-4 py-3 text-right font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody>
                {#each Array(6) as _, indiceFila (indiceFila)}
                  <tr class="border-t border-border" aria-hidden="true">
                    {#each Array(5) as _, indiceColumna (indiceColumna)}
                      <td class="px-4 py-4">
                        <span
                          class="esqueleto block h-4"
                          style="width: {anchosEsqueleto[(indiceColumna + indiceFila) % anchosEsqueleto.length]}"
                        ></span>
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else if filasProductos.length === 0}
          <div class="flex flex-col items-center justify-center gap-1.5 px-6 py-16 text-center">
            <span class="mb-1 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Search size={20} strokeWidth={1.8} />
            </span>
            <p class="text-sm font-medium text-foreground">No se encontraron productos</p>
            <p class="text-sm text-muted-foreground">
              Prueba con otro nombre, código de barras o categoría.
            </p>
          </div>
        {:else}
          <div class="overflow-x-auto">
            <table class="w-full min-w-[780px] text-left text-sm">
              <thead class="sticky top-0 bg-muted/60 text-[0.6875rem] tracking-[0.06em] text-muted-foreground uppercase">
                <tr>
                  <th class="px-4 py-3 font-semibold">Producto</th>
                  <th class="px-4 py-3 font-semibold">Presentación</th>
                  <th class="px-4 py-3 font-semibold">Stock</th>
                  <th class="px-4 py-3 text-right font-semibold">Precio</th>
                  <th class="px-4 py-3 text-right font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody>
                {#each filasProductos as fila (`${fila.producto.id}-${fila.presentacion.id}`)}
                  {@const stock = estadoStock(fila.producto, fila.presentacion)}
                  {@const agotado = estaAgotado(fila.producto, fila.presentacion)}
                  <tr class="fila-tabla border-t border-border align-middle">
                    <td class="min-w-[200px] px-4 py-3.5">
                      <div class="flex flex-col gap-1">
                        <div class="flex flex-wrap items-start gap-x-2 gap-y-1">
                          <span class="leading-snug font-medium break-words text-foreground">
                            {formatearTextoVisible(fila.producto.nombre)}
                          </span>
                          {#if fila.producto.requiereReceta}
                            <EtiquetaEstado tono="aviso">Receta</EtiquetaEstado>
                          {/if}
                          {#if fila.producto.controlEspecial}
                            <EtiquetaEstado tono="neutro">Control</EtiquetaEstado>
                          {/if}
                        </div>
                        <span class="text-xs leading-4 break-words text-muted-foreground">
                          {[formatearTextoVisible(fila.producto.categoriaNombre), formatearTextoVisible(fila.producto.componentes[0])]
                            .filter(Boolean)
                            .join(' · ') || 'Sin categoría'}
                        </span>
                        {#if fila.producto.componentes[1]}
                          <span class="text-xs leading-4 break-words text-muted-foreground">
                            {formatearTextoVisible(fila.producto.componentes[1])}
                          </span>
                        {/if}
                      </div>
                    </td>
                    <td class="px-4 py-3.5">
                      <div class="flex items-center gap-2">
                        <span class="rounded-md border border-border bg-muted px-2 py-1 font-mono text-[0.6875rem] font-medium text-foreground">
                          {fila.presentacion.abreviaturaTipoPresentacion}
                        </span>
                        <span class="text-muted-foreground">
                          {formatearTextoVisible(fila.presentacion.tipoPresentacion)} · {fila.presentacion.abreviaturaUnidadMedida}
                        </span>
                      </div>
                    </td>
                    <td class="px-4 py-3.5">
                      <EtiquetaEstado tono={stock.tono} punto>{stock.texto}</EtiquetaEstado>
                    </td>
                    <td class="px-4 py-3.5 text-right font-semibold whitespace-nowrap text-foreground tabular-nums">
                      Q {fila.presentacion.precioVenta.toFixed(2)}
                    </td>
                    <td class="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        class="boton boton-sm {agotado
                          ? 'boton-secundario'
                          : 'border-primary/15 bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground'}"
                        onclick={() => agregarAlCarrito(fila.producto, fila.presentacion)}
                        aria-label={`Agregar ${formatearTextoVisible(fila.producto.nombre)} ${formatearTextoVisible(fila.presentacion.tipoPresentacion)}`}
                        disabled={agotado}
                      >
                        <Plus size={14} strokeWidth={2.2} />
                        {estaVencido(fila.producto, fila.presentacion)
                          ? 'Lote vencido'
                          : agotado
                            ? 'Agotado'
                            : 'Agregar'}
                      </button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </section>
    </div>

    <aside class="flex flex-col gap-3 xl:sticky xl:top-20 xl:self-start">
      <section class="tarjeta flex flex-col overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div class="flex items-center gap-3">
            <span class="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <ShoppingCart size={19} strokeWidth={1.8} />
            </span>
            <div>
              <h2 class="seccion-titulo">Carrito actual</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">
                {carrito.cantidadLineas} {carrito.cantidadLineas === 1 ? 'línea' : 'líneas'} · {carrito.cantidadUnidades} {carrito.cantidadUnidades === 1 ? 'unidad' : 'unidades'}
              </p>
            </div>
          </div>

          {#if carrito.cantidadLineas > 0}
            <button
              type="button"
              class="boton boton-fantasma boton-sm text-muted-foreground hover:text-destructive"
              onclick={() => carrito.vaciar()}
            >
              Vaciar
            </button>
          {/if}
        </div>

        {#if carrito.cantidadLineas === 0}
          <div class="flex min-h-[230px] flex-col items-center justify-center gap-1.5 px-6 py-10 text-center">
            <span class="mb-1 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShoppingCart size={22} strokeWidth={1.8} />
            </span>
            <p class="text-sm font-medium text-foreground">El carrito está vacío</p>
            <p class="text-sm text-muted-foreground">
              Busca un producto o presiona <kbd class="rounded border border-border bg-card px-1 font-sans text-[0.6875rem] font-semibold">Enter</kbd> para agregar el primero.
            </p>
          </div>
        {:else}
          <ul class="max-h-[46vh] divide-y divide-border overflow-y-auto">
            {#each carrito.items as item (item.lineaId)}
              {@const sinStockDisponible = !item.esServicio && item.cantidad >= item.stockDisponible}
              <li class="px-5 py-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p class="truncate text-sm leading-5 font-medium text-foreground">{item.nombreProducto}</p>
                    <p class="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.nombrePresentacion} · {item.codigoBarras ?? 'Sin código'}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="boton boton-fantasma boton-icono boton-sm -mt-1 -mr-2 shrink-0 hover:bg-destructive-soft hover:text-destructive"
                    onclick={() => carrito.remover(item.lineaId)}
                    aria-label={`Quitar ${item.nombreProducto} del carrito`}
                  >
                    <Trash2 size={15} strokeWidth={1.8} />
                  </button>
                </div>

                <div class="mt-3 flex flex-wrap items-end gap-3">
                  <div class="shrink-0">
                    <span class="mb-1 block text-[0.6875rem] font-medium text-muted-foreground">Cantidad</span>
                    <div class="inline-flex h-9 items-center justify-between rounded-lg border border-border bg-card {sinStockDisponible ? 'border-destructive/60 bg-destructive-soft/40 text-destructive' : ''}">
                      <button
                        type="button"
                        class="flex h-full w-9 items-center justify-center rounded-l-lg text-foreground transition-colors duration-100 hover:bg-muted disabled:opacity-40"
                        onclick={() => carrito.disminuir(item.lineaId)}
                        aria-label="Disminuir cantidad"
                      >
                        <Minus size={14} strokeWidth={2} />
                      </button>
                      <span class="min-w-8 px-1 text-center text-sm font-semibold tabular-nums">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        class="flex h-full w-9 items-center justify-center rounded-r-lg text-foreground transition-colors duration-100 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        onclick={() => {
                          const aumento = carrito.aumentar(item.lineaId);
                          if (!aumento && !item.esServicio) {
                            mostrarToast('No hay más stock disponible para este producto.', 'error');
                          }
                        }}
                        aria-label="Aumentar cantidad"
                        disabled={sinStockDisponible}
                      >
                        <Plus size={14} strokeWidth={2} />
                      </button>
                    </div>
                  </div>

                  <label class="min-w-[84px] flex-1">
                    <span class="mb-1 block text-[0.6875rem] font-medium text-muted-foreground">Precio</span>
                    {#if data.puedeEditarPrecio}
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputmode="decimal"
                        class="campo h-9 min-h-9 px-2.5 text-sm font-medium tabular-nums"
                        value={item.precioUnit}
                        oninput={(evento) => alCambiarPrecio(item.lineaId, evento.currentTarget.value)}
                        aria-label={`Precio unitario de ${item.nombreProducto}`}
                      />
                    {:else}
                      <span class="flex h-9 items-center text-sm font-medium text-foreground tabular-nums">
                        Q {item.precioUnit.toFixed(2)}
                      </span>
                    {/if}
                  </label>

                  <div class="ml-auto shrink-0 text-right">
                    <span class="mb-1 block text-[0.6875rem] font-medium text-muted-foreground">Subtotal</span>
                    <span class="flex h-9 items-center text-sm font-semibold text-foreground tabular-nums">
                      Q {item.subtotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {#if !item.esServicio}
                  <p class={`mt-2 text-[0.6875rem] ${sinStockDisponible ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
                    {sinStockDisponible ? `Stock máximo: ${item.stockDisponible}` : `Disponible: ${item.stockDisponible}`}
                  </p>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}

        <div class="border-t border-border bg-muted/30 px-5 py-4">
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
            <div class="flex items-baseline justify-between border-t border-border pt-3">
              <span class="text-sm font-medium text-foreground">Total</span>
              <span class="text-[1.75rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                Q {carrito.totales.total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <button
        type="button"
        class="boton boton-primario boton-lg w-full justify-between px-5"
        disabled={carrito.cantidadLineas === 0 || procesandoVenta}
        onclick={abrirCobro}
      >
        <span class="flex items-center gap-2">
          <ShoppingCart size={18} strokeWidth={1.9} />
          {procesandoVenta ? 'Procesando...' : 'Cobrar'}
        </span>
        <span class="tabular-nums">Q {carrito.totales.total.toFixed(2)}</span>
      </button>
      <p class="text-center text-xs text-muted-foreground">
        Presiona <kbd class="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-muted-foreground">F9</kbd> para abrir el cobro
      </p>
    </aside>
  </div>
</div>

<FormularioModal
  bind:abrir={panelClienteAbierto}
  titulo="Cliente y receptor"
  descripcion="Opcional. Si no eliges cliente, la venta queda como consumidor final."
  ancho="mediano"
  pie={pieCliente}
>
  <ClientePicker
    clientes={data.clientes}
    bind:clienteId
    bind:nitReceptor
    bind:nombreReceptor
    bind:direccionReceptor
  />
</FormularioModal>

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
    procesandoVenta = true;
    return async ({ result, update }) => {
      procesandoVenta = false;

      if (result.type === 'success') {
        carrito.vaciar();
        clienteId = null;
        nitReceptor = '';
        nombreReceptor = '';
        direccionReceptor = '';
        metodoPago = 'EFECTIVO';
        efectivoRecibido = null;
        pagosMixtos = [];

        mostrarToast('Venta realizada', 'exito');
        entradaBusqueda?.focus();
      }

      if (result.type === 'failure') {
        const error = result.data?.error;
        if (typeof error === 'string' && error.trim() !== '') {
          const mensaje = error.toLowerCase().startsWith('venta no fue creada')
            ? error
            : `Venta no fue creada: ${error}`;
          mostrarToast(mensaje, 'error');
        } else {
          mostrarToast('Venta no fue creada: ocurrió un error inesperado.', 'error');
        }
      }

      await update();
    };
  }}
>
  <input type="hidden" name="payload" value={payloadVenta} />
</form>
