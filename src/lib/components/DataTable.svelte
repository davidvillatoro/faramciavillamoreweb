<script lang="ts" generics="TFila extends { id: string }">
  import type { Snippet } from 'svelte';
  import { navigating, page } from '$app/state';
  import ChevronLeft from 'lucide-svelte/icons/chevron-left';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import Inbox from 'lucide-svelte/icons/inbox';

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
    cargando,
    columnasEsqueleto = 5,
    filasEsqueleto = 6,
  }: {
    filas: TFila[];
    titulo?: string;
    descripcion?: string;
    pagina?: number;
    totalPaginas?: number;
    total?: number;
    etiquetaVacio?: string;
    enlacePagina?: (pagina: number) => string;
    barra?: Snippet;
    encabezado?: Snippet;
    fila?: Snippet<[TFila]>;
    vacio?: Snippet;
    cargando?: boolean;
    columnasEsqueleto?: number;
    filasEsqueleto?: number;
  } = $props();

  let hayAnterior = $derived(pagina > 1);
  let haySiguiente = $derived(pagina < totalPaginas);

  let cargandoInterno = $derived(
    cargando ??
      (navigating.to?.url.pathname === page.url.pathname &&
        navigating.from?.url.pathname === page.url.pathname &&
        navigating.to?.url.search !== navigating.from?.url.search),
  );

  const anchosEsqueleto = ['42%', '64%', '36%', '28%', '48%', '32%', '24%'];
</script>

<section
  class="tarjeta overflow-hidden"
  aria-busy={cargandoInterno ? 'true' : undefined}
>
  {#if titulo || descripcion || barra}
    <div class="flex flex-wrap items-end justify-between gap-4 border-b border-border px-5 py-4">
      <div class="min-w-0">
        {#if titulo}
          <h2 class="seccion-titulo">{titulo}</h2>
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
        {#if cargandoInterno}
          <tr class="sr-only">
            <td>Cargando registros…</td>
          </tr>
          {#each Array(filasEsqueleto) as _, indiceFila (indiceFila)}
            <tr class="border-b border-border last:border-b-0" aria-hidden="true">
              {#each Array(columnasEsqueleto) as _, indiceColumna (indiceColumna)}
                <td class="tabla-celda">
                  <span
                    class="esqueleto block h-4"
                    style="width: {anchosEsqueleto[(indiceColumna + indiceFila) % anchosEsqueleto.length]}"
                  ></span>
                </td>
              {/each}
            </tr>
          {/each}
        {:else if filas.length > 0}
          {#each filas as item (item.id)}
            <tr class="tabla-fila border-b border-border last:border-b-0">
              {@render fila?.(item)}
            </tr>
          {/each}
        {:else}
          <tr>
            <td colspan="999" class="px-5 py-4">
              {#if vacio}
                {@render vacio()}
              {:else}
                <div class="flex flex-col items-center gap-2 py-10 text-center">
                  <span class="flex size-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
                    <Inbox size={20} strokeWidth={1.8} />
                  </span>
                  <p class="mt-1 text-sm font-medium text-foreground">{etiquetaVacio}</p>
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
    class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-sm text-muted-foreground"
  >
    <p>
      Mostrando <strong class="font-semibold text-foreground">{filas.length}</strong> de
      <strong class="font-semibold text-foreground">{total}</strong> registros · Página
      <strong class="font-semibold text-foreground">{pagina}</strong> de
      <strong class="font-semibold text-foreground">{totalPaginas}</strong>
    </p>

    <nav class="flex items-center gap-2" aria-label="Paginación">
      {#if enlacePagina && hayAnterior}
        <a href={enlacePagina(pagina - 1)} class="boton boton-secundario boton-sm">
          <ChevronLeft size={15} strokeWidth={1.9} />
          Anterior
        </a>
      {:else}
        <span class="boton boton-secundario boton-sm pointer-events-none opacity-45" aria-disabled="true">
          <ChevronLeft size={15} strokeWidth={1.9} />
          Anterior
        </span>
      {/if}

      {#if enlacePagina && haySiguiente}
        <a href={enlacePagina(pagina + 1)} class="boton boton-secundario boton-sm">
          Siguiente
          <ChevronRight size={15} strokeWidth={1.9} />
        </a>
      {:else}
        <span class="boton boton-secundario boton-sm pointer-events-none opacity-45" aria-disabled="true">
          Siguiente
          <ChevronRight size={15} strokeWidth={1.9} />
        </span>
      {/if}
    </nav>
  </div>
</section>

<style>
  .tabla-columnas :global(thead tr) {
    border-bottom: 1px solid var(--border);
    background: color-mix(in srgb, var(--secondary) 72%, var(--card));
  }

  .tabla-columnas :global(th) {
    padding: 0.75rem 1.25rem;
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .tabla-columnas :global(td) {
    padding: 0.9375rem 1.25rem;
    vertical-align: middle;
  }
</style>
