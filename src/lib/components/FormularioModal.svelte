<script lang="ts">
  import type { Snippet } from 'svelte'
  import X from 'lucide-svelte/icons/x'

  let {
    abrir = $bindable(false),
    titulo,
    descripcion = '',
    ancho = 'normal',
    pie,
    children,
  }: {
    abrir?: boolean
    titulo: string
    descripcion?: string
    ancho?: 'normal' | 'amplio' | 'extra'
    pie?: Snippet
    children?: Snippet
  } = $props()

  let idTitulo = $state(`titulo-modal-${crypto.randomUUID()}`)

  const clasesAncho: Record<'normal' | 'amplio' | 'extra', string> = {
    normal: 'max-w-lg',
    amplio: 'max-w-4xl',
    extra: 'max-w-6xl',
  }

  let claseAncho = $derived(clasesAncho[ancho] ?? clasesAncho.normal)

  function cerrar(): void {
    abrir = false
  }

  function alTeclear(evento: KeyboardEvent): void {
    if (abrir && evento.key === 'Escape') {
      cerrar()
    }
  }
</script>

<svelte:window onkeydown={alTeclear} />

{#if abrir}
  <div
    class="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
    role="presentation"
  >
    <button
      type="button"
      aria-label="Cerrar diálogo"
      tabindex="-1"
      onclick={cerrar}
      class="absolute inset-0 h-full w-full cursor-default bg-foreground/50 backdrop-blur-[2px] motion-safe:animate-in motion-safe:fade-in"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      class="relative flex max-h-[90vh] w-full {claseAncho} flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:zoom-in-95"
    >
      <div class="flex items-start justify-between gap-4 border-b px-6 py-4">
        <div class="min-w-0">
          <h2 id={idTitulo} class="text-lg font-semibold text-foreground">{titulo}</h2>
          {#if descripcion}
            <p class="mt-1 text-sm text-muted-foreground">{descripcion}</p>
          {/if}
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onclick={cerrar}
          class="shrink-0 rounded-lg border p-1.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
        >
          <X size={18} strokeWidth={1.8} />
        </button>
      </div>

      <div class="overflow-y-auto px-6 py-5">
        {@render children?.()}
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2 border-t px-6 py-4">
        {#if pie}
          {@render pie()}
        {:else}
          <button
            type="button"
            onclick={cerrar}
            class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent"
          >
            Cancelar
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}
