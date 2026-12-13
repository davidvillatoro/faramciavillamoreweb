<script lang="ts">
  import type { ComponentType } from 'svelte'

  let {
    titulo,
    valor,
    descripcion = '',
    icono,
  }: {
    titulo: string
    valor: string
    descripcion?: string
    icono: ComponentType
  } = $props()

  let Icono = $derived(icono)
</script>

<article
  class="rounded-xl border bg-card p-5 text-card-foreground shadow-sm transition hover:border-primary/30 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
>
  <div class="flex items-start justify-between gap-4">
    <div>
      <p class="text-sm font-medium text-muted-foreground">{titulo}</p>
      <p class="mt-2 text-3xl font-semibold tracking-tight text-foreground">{valor}</p>
      {#if descripcion}
        <p class="mt-1 text-xs text-muted-foreground">{descripcion}</p>
      {/if}
    </div>
    <span class="rounded-lg border bg-accent p-2.5 text-accent-foreground">
      <Icono size={20} strokeWidth={1.8} />
    </span>
  </div>
</article>
