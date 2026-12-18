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

<article class="tarjeta tarjeta-interactiva p-4">
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2.5">
        <span class="rounded-lg bg-accent p-2 text-accent-foreground" aria-hidden="true">
          <Pill size={16} strokeWidth={1.8} />
        </span>
        <div class="min-w-0">
          <h3 class="truncate font-semibold text-foreground">{producto.nombre}</h3>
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
        <span class="badge-base badge-neutro">
          <Stethoscope size={12} /> Servicio
        </span>
      {/if}
      {#if producto.requiereReceta}
        <span class="badge-base badge-aviso">
          <ShieldAlert size={12} /> Receta
        </span>
      {/if}
      {#if producto.controlEspecial}
        <span class="badge-base badge-peligro">Control</span>
      {/if}
    </div>
  </div>

  <div class="mt-4 space-y-2">
    {#if producto.presentaciones.length === 0}
      <p class="rounded-lg border border-dashed border-input px-3 py-2 text-sm text-muted-foreground">
        Sin presentaciones activas disponibles.
      </p>
    {:else}
      {#each producto.presentaciones as presentacion (presentacion.id)}
        <div class="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3 py-2">
          <div class="min-w-0">
            <p class="truncate text-sm font-medium text-foreground">
              {presentacion.tipoPresentacion}
              <span class="text-muted-foreground">({presentacion.abreviaturaUnidadMedida})</span>
            </p>
            <p class="truncate text-xs text-muted-foreground">
              {presentacion.codigoBarras ?? 'Sin código de barras'}
            </p>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-sm font-semibold tabular-nums text-foreground">
              Q {presentacion.precioVenta.toFixed(2)}
            </span>
            <button
              type="button"
              class="boton boton-primario boton-sm"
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
