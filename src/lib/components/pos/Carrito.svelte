<script lang="ts">
  import Minus from 'lucide-svelte/icons/minus'
  import Plus from 'lucide-svelte/icons/plus'
  import ShoppingCart from 'lucide-svelte/icons/shopping-cart'
  import Trash2 from 'lucide-svelte/icons/trash-2'
  import type { CarritoPOS } from './carrito.svelte.js'

  let {
    carrito,
    puedeEditarPrecio = false,
  }: {
    carrito: CarritoPOS
    puedeEditarPrecio?: boolean
  } = $props()


  function alCambiarPrecio(lineaId: string, valor: string): void {
    const precio = Number.parseFloat(valor)
    if (Number.isNaN(precio)) return
    carrito.actualizarItem(lineaId, { precioUnit: precio })
  }


</script>

<section class="flex h-full min-h-0 flex-col rounded-2xl border bg-card text-card-foreground shadow-sm">
  <div class="flex items-center justify-between gap-3 border-b px-4 py-3">
    <div class="flex items-center gap-2">
      <span class="rounded-lg bg-accent p-2 text-accent-foreground" aria-hidden="true">
        <ShoppingCart size={16} />
      </span>
      <div>
        <h2 class="font-semibold">Carrito</h2>
        <p class="text-xs text-muted-foreground">{carrito.cantidadLineas} líneas · {carrito.cantidadUnidades} unidades</p>
      </div>
    </div>
    <button
      type="button"
      class="rounded-lg border px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => carrito.vaciar()}
      disabled={carrito.items.length === 0}
    >
      Vaciar
    </button>
  </div>

  <div class="min-h-0 flex-1 overflow-auto p-3">
    {#if carrito.items.length === 0}
      <div class="flex h-full min-h-40 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center text-muted-foreground">
        <ShoppingCart size={28} class="mb-3 opacity-50" />
        <p class="font-medium">El carrito está vacío</p>
        <p class="mt-1 text-sm">Busca un producto y agrégalo para iniciar la venta.</p>
      </div>
    {:else}
      <div class="space-y-3">
        {#each carrito.items as item (item.lineaId)}
          <article class="rounded-xl border bg-background/60 p-3">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate font-medium">{item.nombreProducto}</p>
                <p class="truncate text-xs text-muted-foreground">
                  {item.nombrePresentacion}
                  {#if item.codigoBarras}
                    · {item.codigoBarras}
                  {/if}
                </p>
                <div class="mt-1 flex flex-wrap gap-1">
                  {#if item.esServicio}
                    <span class="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">Servicio</span>
                  {/if}
                  {#if item.requiereReceta}
                    <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">Requiere receta</span>
                  {/if}
                  {#if item.controlEspecial}
                    <span class="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive">Control especial</span>
                  {/if}
                </div>
              </div>
              <button
                type="button"
                class="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                onclick={() => carrito.remover(item.lineaId)}
                aria-label={`Quitar ${item.nombreProducto}`}
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div class="text-xs text-muted-foreground">
                Cantidad
                <div class="mt-1 inline-flex w-full items-center justify-between rounded-lg border bg-background">
                  <button
                    type="button"
                    class="rounded-l-lg px-3 py-2 transition hover:bg-accent"
                    onclick={() => carrito.disminuir(item.lineaId)}
                    aria-label="Disminuir cantidad"
                  >
                    <Minus size={14} />
                  </button>
                  <span class="min-w-10 px-2 py-2 text-center text-sm font-semibold tabular-nums text-foreground">
                    {item.cantidad}
                  </span>
                  <button
                    type="button"
                    class="rounded-r-lg px-3 py-2 transition hover:bg-accent"
                    onclick={() => carrito.aumentar(item.lineaId)}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <label class="block text-xs text-muted-foreground">
                Precio
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputmode="decimal"
                  class="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-70"
                  value={item.precioUnit}
                  disabled={!puedeEditarPrecio}
                  oninput={(evento) => alCambiarPrecio(item.lineaId, evento.currentTarget.value)}
                />
              </label>

              <div class="text-xs text-muted-foreground">
                Subtotal
                <p class="mt-1 rounded-lg bg-muted px-3 py-2 text-sm font-semibold tabular-nums text-foreground">
                  Q {item.subtotal.toFixed(2)}
                </p>
              </div>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </div>

  <div class="space-y-2 border-t px-4 py-4">
    <div class="flex items-center justify-between text-sm">
      <span class="text-muted-foreground">Subtotal</span>
      <span class="font-medium tabular-nums">Q {carrito.totales.subtotal.toFixed(2)}</span>
    </div>
    <div class="flex items-center justify-between text-sm">
      <span class="text-muted-foreground">Descuento</span>
      <span class="font-medium tabular-nums">Q {carrito.totales.descuento.toFixed(2)}</span>
    </div>
    <div class="flex items-center justify-between text-sm">
      <span class="text-muted-foreground">Impuesto</span>
      <span class="font-medium tabular-nums">Q {carrito.totales.impuesto.toFixed(2)}</span>
    </div>
    <div class="flex items-center justify-between border-t pt-2 text-base font-semibold">
      <span>Total</span>
      <span class="tabular-nums text-primary">Q {carrito.totales.total.toFixed(2)}</span>
    </div>
  </div>
</section>
