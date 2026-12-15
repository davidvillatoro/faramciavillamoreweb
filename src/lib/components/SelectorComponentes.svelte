<script lang="ts">
  import Check from 'lucide-svelte/icons/check'
  import Search from 'lucide-svelte/icons/search'
  import X from 'lucide-svelte/icons/x'

  type ComponenteOpcion = { id: string; nombre: string; activo?: boolean }

  let {
    componentes,
    seleccionados = [],
    alCambiar,
    deshabilitado = false,
  }: {
    componentes: ComponenteOpcion[]
    seleccionados?: string[]
    alCambiar: (ids: string[]) => void
    deshabilitado?: boolean
  } = $props()

  let busqueda = $state('')

  let filtrados = $derived(
    componentes.filter((componente) =>
      componente.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
    ),
  )

  let seleccionadosSet = $derived(new Set(seleccionados))

  let nombresSeleccionados = $derived(
    seleccionados.map(
      (id) => componentes.find((componente) => componente.id === id)?.nombre ?? id,
    ),
  )

  function alternar(id: string): void {
    if (deshabilitado) return

    if (seleccionadosSet.has(id)) {
      alCambiar(seleccionados.filter((actual) => actual !== id))
    } else {
      alCambiar([...seleccionados, id])
    }
  }

  function quitar(id: string): void {
    if (deshabilitado) return
    alCambiar(seleccionados.filter((actual) => actual !== id))
  }
</script>

<div class="space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <p class="text-xs text-muted-foreground">
      {seleccionados.length}
      {seleccionados.length === 1 ? 'componente seleccionado' : 'componentes seleccionados'}
    </p>
    {#if seleccionados.length > 0 && !deshabilitado}
      <button
        type="button"
        onclick={() => alCambiar([])}
        class="text-xs font-medium text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline"
      >
        Limpiar
      </button>
    {/if}
  </div>

  {#if nombresSeleccionados.length > 0}
    <div class="flex flex-wrap gap-1.5">
      {#each seleccionados as id (id)}
        <span
          class="inline-flex items-center gap-1 rounded-full border bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
        >
          {componentes.find((componente) => componente.id === id)?.nombre ?? id}
          {#if !deshabilitado}
            <button
              type="button"
              aria-label="Quitar componente"
              onclick={() => quitar(id)}
              class="rounded-full p-0.5 transition hover:bg-background"
            >
              <X size={11} strokeWidth={2} />
            </button>
          {/if}
        </span>
      {/each}
    </div>
  {/if}

  <div class="relative">
    <Search
      size={15}
      strokeWidth={1.8}
      class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
    <input
      type="search"
      aria-label="Buscar componente"
      placeholder="Buscar componente…"
      bind:value={busqueda}
      class="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
  </div>

  <div class="max-h-56 space-y-1 overflow-y-auto rounded-lg border p-1.5">
    {#if filtrados.length === 0}
      <p class="px-2 py-3 text-sm text-muted-foreground">No hay componentes que coincidan.</p>
    {:else}
      {#each filtrados as componente (componente.id)}
        {@const seleccionado = seleccionadosSet.has(componente.id)}
        {@const inactivo = componente.activo === false}
        <button
          type="button"
          aria-pressed={seleccionado}
          disabled={inactivo || deshabilitado}
          onclick={() => alternar(componente.id)}
          class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition {seleccionado
            ? 'bg-primary/10 text-foreground'
            : 'hover:bg-accent'} disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span
            class="flex size-4 shrink-0 items-center justify-center rounded border {seleccionado
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-input'}"
          >
            {#if seleccionado}
              <Check size={11} strokeWidth={3} />
            {/if}
          </span>
          <span class="flex-1">{componente.nombre}</span>
          {#if inactivo}
            <span class="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Inactivo</span>
          {/if}
        </button>
      {/each}
    {/if}
  </div>
</div>
