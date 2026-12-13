<script lang="ts">
  import Search from 'lucide-svelte/icons/search'
  import X from 'lucide-svelte/icons/x'

  let {
    valor = $bindable(''),
    nombre = 'q',
    placeholder = 'Buscar registros…',
    etiqueta = 'Buscar',
  }: {
    valor?: string
    nombre?: string
    placeholder?: string
    etiqueta?: string
  } = $props()
</script>

<div class="relative w-full">
  <Search
    size={16}
    strokeWidth={1.8}
    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
    aria-hidden="true"
  />
  <label class="sr-only" for={nombre}>{etiqueta}</label>
  <input
    id={nombre}
    name={nombre}
    type="search"
    {placeholder}
    value={valor}
    oninput={(evento) => (valor = evento.currentTarget.value)}
    class="w-full rounded-lg border bg-background py-2 pl-9 pr-9 text-sm outline-none ring-ring transition focus-visible:ring-2"
  />
  {#if valor !== ''}
    <button
      type="button"
      aria-label="Limpiar búsqueda"
      title="Limpiar búsqueda"
      onclick={() => (valor = '')}
      class="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
    >
      <X size={14} strokeWidth={1.8} />
    </button>
  {/if}
</div>
