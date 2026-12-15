<script lang="ts">
  import Pill from 'lucide-svelte/icons/pill'
  import Plus from 'lucide-svelte/icons/plus'
  import ShieldAlert from 'lucide-svelte/icons/shield-alert'
  import Stethoscope from 'lucide-svelte/icons/stethoscope'
  import type { PresentacionPOS, ProductoPOS } from '#lib/server/pos.js'

  let {
    producto,
    alAgregar,
  }: {
    producto: ProductoPOS
    alAgregar: (producto: ProductoPOS, presentacion: PresentacionPOS) => void
  } = $props()
</script>

<article class="rounded-2xl border bg-card p-4 text-card-foreground shadow-sm transition hover:border-ring/40 hover:shadow-md">
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <span class="rounded-lg bg-accent p-2 text-accent-foreground" aria-hidden="true">
          <Pill size={16} />
        </span>
        <div class="min-w-0">
          <h3 class="truncate font-semibold">{producto.nombre}</h3>
          <p class="truncate text-xs text-muted-foreground">
            {producto.codigo ?? 'Sin código'}
            {#if producto.categoriaNombre}
              · {producto.categoriaNombre}
            {/if}
            {#if producto.laboratorioNombre}
              · {producto.laboratorioNombre}
            {/if}
          </p>
        </div>
      </div>
    </div>

    <div class="flex shrink-0 flex-wrap gap-1">
      {#if producto.esServicio}
        <span class="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1 text-[11px] font-medium text-secondary-foreground">
          <Stethoscope size={12} /> Servicio
        </span>
      {/if}
      {#if producto.requiereReceta}
        <span class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          <ShieldAlert size={12} /> Receta
        </span>
      {/if}
      {#if producto.controlEspecial}
        <span class="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-[11px] font-medium text-destructive">
          Control
        </span>
      {/if}
    </div>
  </div>

  <div class="mt-4 space-y-2">
    {#if producto.presentaciones.length === 0}
      <p class="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
        Sin presentaciones activas disponibles.
      </p>
    {:else}
      {#each producto.presentaciones as presentacion (presentacion.id)}
        <div class="flex items-center justify-between gap-3 rounded-xl border bg-background/60 px-3 py-2">
          <div class="min-w-0">
            <p class="truncate text-sm font-medium">
              {presentacion.tipoPresentacion}
              <span class="text-muted-foreground">({presentacion.abreviaturaUnidadMedida})</span>
            </p>
            <p class="truncate text-xs text-muted-foreground">
              {presentacion.codigoBarras ?? 'Sin código de barras'}
            </p>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-sm font-semibold tabular-nums">Q {presentacion.precioVenta.toFixed(2)}</span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onclick={() => alAgregar(producto, presentacion)}
              aria-label={`Agregar ${producto.nombre} ${presentacion.tipoPresentacion}`}
            >
              <Plus size={15} />
              Agregar
            </button>
          </div>
        </div>
      {/each}
    {/if}
  </div>
</article>
