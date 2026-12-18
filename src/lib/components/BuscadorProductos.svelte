<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'

  type ResultadoBusqueda = {
    productoId: string
    nombre: string
    codigo: string | null
    presentacionId: string | null
    codigoBarras: string | null
    precioVenta: number | null
  }

  let {
    valor = $bindable(''),
    resultados,
    nombreCampo = 'qpos',
    placeholder = 'Buscar por nombre, código o código de barras…',
  }: {
    valor?: string
    resultados: ResultadoBusqueda[]
    nombreCampo?: string
    placeholder?: string
  } = $props()
</script>

<div class="space-y-3">
  <input
    type="search"
    name={nombreCampo}
    value={valor}
    oninput={(evento) => (valor = evento.currentTarget.value)}
    {placeholder}
    class="campo"
  />

  {#if valor.trim() !== ''}
    {#if resultados.length === 0}
      <p class="text-sm text-muted-foreground">No se encontraron productos.</p>
    {:else}
      <ul class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {#each resultados as resultado, indice (indice)}
          <li class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors hover:bg-secondary/60">
            <div class="min-w-0">
              <p class="font-medium text-foreground">{formatearTextoVisible(resultado.nombre)}</p>
              <p class="text-xs text-muted-foreground">
                {resultado.codigo ?? 'Sin código'}
                {#if resultado.codigoBarras}
                  · {resultado.codigoBarras}
                {/if}
              </p>
            </div>
            {#if resultado.precioVenta !== null}
              <span class="text-sm font-semibold text-foreground tabular-nums">{resultado.precioVenta}</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
