<script lang="ts" generics="TFila extends { id: string }">
  import type { Snippet } from 'svelte'
  import ChevronLeft from 'lucide-svelte/icons/chevron-left'
  import ChevronRight from 'lucide-svelte/icons/chevron-right'
  import Inbox from 'lucide-svelte/icons/inbox'

  let {
    filas,
    titulo = '',
    descripcion = '',
    pagina = 1,
    totalPaginas = 1,
    total = 0,
    etiquetaVacio = 'No hay registros.',
    enlacePagina,
    barra,
    encabezado,
    fila,
    vacio,
  }: {
    filas: TFila[]
    titulo?: string
    descripcion?: string
    pagina?: number
    totalPaginas?: number
    total?: number
    etiquetaVacio?: string
    enlacePagina?: (pagina: number) => string
    barra?: Snippet
    encabezado?: Snippet
    fila?: Snippet<[TFila]>
    vacio?: Snippet
  } = $props()

  let hayAnterior = $derived(pagina > 1)
  let haySiguiente = $derived(pagina < totalPaginas)

  const clasesEnlacePaginacion =
    'inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium transition hover:bg-accent'
  const clasesPaginacionDeshabilitada =
    'inline-flex cursor-not-allowed items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium text-muted-foreground opacity-50'
</script>

<section
  class="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
>
  {#if titulo || descripcion || barra}
    <div class="flex flex-wrap items-end justify-between gap-4 px-5 py-4">
      <div class="min-w-0">
        {#if titulo}
          <h2 class="text-base font-semibold text-foreground">{titulo}</h2>
        {/if}
        {#if descripcion}
          <p class="mt-1 text-sm text-muted-foreground">{descripcion}</p>
        {/if}
      </div>
      {#if barra}
        <div class="flex flex-wrap items-center gap-2">
          {@render barra()}
        </div>
      {/if}
    </div>
  {/if}

  <div class="overflow-x-auto">
    <table class="tabla-columnas w-full min-w-[640px] text-sm">
      {#if encabezado}
        <thead>
          <tr>{@render encabezado()}</tr>
        </thead>
      {/if}
      <tbody>
        {#if filas.length > 0}
          {#each filas as item, indice (item.id)}
            <tr
              class="motion-safe:animate-in motion-safe:fade-in [animation-fill-mode:both]"
              style="animation-delay: {Math.min(indice * 40, 320)}ms"
            >
              {@render fila?.(item)}
            </tr>
          {/each}
        {:else}
          <tr>
            <td colspan="999" class="px-5 py-4">
              {#if vacio}
                {@render vacio()}
              {:else}
                <div class="flex flex-col items-center gap-2 py-8 text-center">
                  <span class="rounded-full border bg-accent p-3 text-accent-foreground">
                    <Inbox size={22} strokeWidth={1.8} />
                  </span>
                  <p class="text-sm font-medium text-foreground">{etiquetaVacio}</p>
                  <p class="text-xs text-muted-foreground">
                    Ajusta la búsqueda o crea el primer registro.
                  </p>
                </div>
              {/if}
            </td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>

  <div
    class="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm text-muted-foreground"
  >
    <p>
      Mostrando <strong class="font-semibold text-foreground">{filas.length}</strong> de
      <strong class="font-semibold text-foreground">{total}</strong> registros · Página
      <strong class="font-semibold text-foreground">{pagina}</strong> de
      <strong class="font-semibold text-foreground">{totalPaginas}</strong>
    </p>

    <nav class="flex items-center gap-2" aria-label="Paginación">
      {#if enlacePagina && hayAnterior}
        <a href={enlacePagina(pagina - 1)} class={clasesEnlacePaginacion}>
          <ChevronLeft size={16} strokeWidth={1.8} />
          Anterior
        </a>
      {:else}
        <span class={clasesPaginacionDeshabilitada} aria-disabled="true">
          <ChevronLeft size={16} strokeWidth={1.8} />
          Anterior
        </span>
      {/if}

      {#if enlacePagina && haySiguiente}
        <a href={enlacePagina(pagina + 1)} class={clasesEnlacePaginacion}>
          Siguiente
          <ChevronRight size={16} strokeWidth={1.8} />
        </a>
      {:else}
        <span class={clasesPaginacionDeshabilitada} aria-disabled="true">
          Siguiente
          <ChevronRight size={16} strokeWidth={1.8} />
        </span>
      {/if}
    </nav>
  </div>
</section>

<style>
  .tabla-columnas :global(thead tr) {
    border-bottom: 1px solid var(--border);
    background: var(--secondary);
  }

  .tabla-columnas :global(th) {
    padding: 0.75rem 1.25rem;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
    color: var(--muted-foreground);
  }

  .tabla-columnas :global(tbody tr) {
    border-bottom: 1px solid var(--border);
    transition: background-color 150ms ease;
  }

  .tabla-columnas :global(tbody tr:last-child) {
    border-bottom: none;
  }

  .tabla-columnas :global(tbody tr:hover) {
    background: var(--accent);
  }

  .tabla-columnas :global(td) {
    padding: 0.875rem 1.25rem;
    vertical-align: middle;
  }
</style>
