<script lang="ts">
  import Check from 'lucide-svelte/icons/check'
  import X from 'lucide-svelte/icons/x'
  import { cerrarToast, estadoToasts } from '#lib/toast.svelte.js'
</script>

<div
  class="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(92vw,360px)] flex-col gap-2"
  aria-live="polite"
>
  {#each estadoToasts.elementos as toast (toast.id)}
    <div
      role={toast.tipo === 'error' ? 'alert' : 'status'}
      class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-card px-4 py-3 text-card-foreground shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 {toast.tipo ===
      'error'
        ? 'border-destructive/40'
        : 'border-villamore-turquesa/40'}"
    >
      <span
        class="mt-0.5 shrink-0 rounded-full p-1 {toast.tipo === 'error'
          ? 'bg-destructive/15 text-destructive'
          : 'bg-accent text-accent-foreground'}"
        aria-hidden="true"
      >
        {#if toast.tipo === 'error'}
          <X size={14} strokeWidth={2.2} />
        {:else}
          <Check size={14} strokeWidth={2.2} />
        {/if}
      </span>
      <p class="min-w-0 flex-1 text-sm leading-5">{toast.mensaje}</p>
      <button
        type="button"
        aria-label="Cerrar notificación"
        onclick={() => cerrarToast(toast.id)}
        class="shrink-0 rounded-full p-0.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
      >
        <X size={15} strokeWidth={1.8} />
      </button>
    </div>
  {/each}
</div>
