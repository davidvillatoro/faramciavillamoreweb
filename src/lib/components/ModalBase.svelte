<script lang="ts">
  import type { Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import X from 'lucide-svelte/icons/x';
  import { transicionModal } from '#lib/animaciones.js';
  import { modalAccesible } from '#lib/acciones/modal.js';

  type AnchoModal = 'normal' | 'mediano' | 'amplio' | 'extra';

  let {
    abierto = false,
    titulo,
    descripcion = '',
    ancho = 'normal',
    cerrable = true,
    alCerrar,
    children,
    pie,
  }: {
    abierto?: boolean;
    titulo: string;
    descripcion?: string;
    ancho?: AnchoModal;
    cerrable?: boolean;
    alCerrar: () => void;
    children?: Snippet;
    pie?: Snippet;
  } = $props();

  let idTitulo = $state(`titulo-modal-${crypto.randomUUID()}`);
  let idDescripcion = $state(`descripcion-modal-${crypto.randomUUID()}`);
  let duracionFondo = $derived(prefersReducedMotion.current ? 0 : 150);

  const clasesAncho: Record<AnchoModal, string> = {
    normal: 'max-w-lg',
    mediano: 'max-w-2xl',
    amplio: 'max-w-4xl',
    extra: 'max-w-6xl',
  };

  let claseAncho = $derived(clasesAncho[ancho] ?? clasesAncho.normal);

  function cerrar(): void {
    if (cerrable) {
      alCerrar();
    }
  }
</script>

{#if abierto}
  <div
    class="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
    role="presentation"
    use:modalAccesible={{ alCerrar: cerrar }}
  >
    <button
      type="button"
      aria-label="Cerrar diálogo"
      tabindex="-1"
      data-cerrar-modal
      onclick={cerrar}
      transition:fade={{ duration: duracionFondo }}
      class="absolute inset-0 h-full w-full cursor-default bg-slate-950/45 backdrop-blur-[2px]"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      aria-describedby={descripcion ? idDescripcion : undefined}
      tabindex="-1"
      transition:transicionModal
      class="relative z-10 flex max-h-[min(90vh,900px)] w-full {claseAncho} flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[var(--shadow-modal)] focus:outline-none"
    >
      <div class="flex items-start justify-between gap-4 border-b px-6 py-4">
        <div class="min-w-0">
          <h2 id={idTitulo} class="text-lg font-semibold tracking-[-0.015em] text-foreground">
            {titulo}
          </h2>
          {#if descripcion}
            <p id={idDescripcion} class="mt-1 text-sm leading-5 text-muted-foreground">
              {descripcion}
            </p>
          {/if}
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onclick={cerrar}
          disabled={!cerrable}
          class="boton boton-fantasma boton-icono boton-sm -mr-1.5 -mt-1 shrink-0"
        >
          <X size={18} strokeWidth={1.8} />
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        {@render children?.()}
      </div>

      {#if pie}
        <div class="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-6 py-4">
          {@render pie()}
        </div>
      {/if}
    </div>
  </div>
{/if}
