<script lang="ts">
  import type { SeccionNavegacion } from '#lib/config/navegacion.js';

  let {
    seccion,
    activo = false,
    alNavegar,
  }: { seccion: SeccionNavegacion; activo?: boolean; alNavegar?: () => void } = $props();
  let Icono = $derived(seccion.icono);
</script>

{#if seccion.proximamente}
  <div
    class="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-sidebar-muted/65"
    aria-disabled="true"
    title="Próximamente"
  >
    <Icono size={18} strokeWidth={1.8} />
    <span class="flex-1">{seccion.titulo}</span>
    <span class="rounded-full border border-sidebar-border px-2 py-0.5 text-[0.5625rem] font-semibold tracking-[0.08em] uppercase">
      Pronto
    </span>
  </div>
{:else}
  <a
    href={seccion.href}
    onclick={() => alNavegar?.()}
    class="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-[background-color,color] duration-150 {activo
      ? 'bg-sidebar-active text-sidebar-active-foreground shadow-[inset_0_0_0_1px_rgba(45,212,191,0.18)]'
      : 'text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground'}"
    aria-current={activo ? 'page' : undefined}
  >
    <Icono
      size={18}
      strokeWidth={1.8}
      class={activo ? 'text-teal-300' : 'text-sidebar-muted transition-colors duration-150 group-hover:text-sidebar-foreground'}
    />
    <span class="flex-1">{seccion.titulo}</span>
    {#if activo}
      <span class="size-1.5 rounded-full bg-teal-300" aria-hidden="true"></span>
    {/if}
  </a>
{/if}
