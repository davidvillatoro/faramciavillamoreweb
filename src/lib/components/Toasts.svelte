<script lang="ts">
  import Check from 'lucide-svelte/icons/check';
  import X from 'lucide-svelte/icons/x';
  import { transicionToast } from '#lib/animaciones.js';
  import { cerrarToast, estadoToasts } from '#lib/toast.svelte.js';
</script>

<div
  class="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-[min(92vw,380px)] flex-col gap-2.5"
  aria-live="polite"
>
  {#each estadoToasts.elementos as toast (toast.id)}
    <div
      role={toast.tipo === 'error' ? 'alert' : 'status'}
      transition:transicionToast
      class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-card px-4 py-3.5 text-card-foreground shadow-[var(--shadow-popover)] {toast.tipo ===
      'error'
        ? 'border-destructive/35'
        : 'border-primary/25'}"
    >
      <span
        class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full {toast.tipo ===
        'error'
          ? 'bg-destructive-soft text-destructive'
          : 'bg-accent text-accent-foreground'}"
        aria-hidden="true"
      >
        {#if toast.tipo === 'error'}
          <X size={14} strokeWidth={2.2} />
        {:else}
          <Check size={14} strokeWidth={2.4} />
        {/if}
      </span>
      <p class="min-w-0 flex-1 pt-0.5 text-sm leading-5 font-medium">{toast.mensaje}</p>
      <button
        type="button"
        aria-label="Cerrar notificación"
        onclick={() => cerrarToast(toast.id)}
        class="boton boton-fantasma boton-icono boton-sm -mt-0.5 -mr-1.5 shrink-0"
      >
        <X size={15} strokeWidth={1.9} />
      </button>
    </div>
  {/each}
</div>
