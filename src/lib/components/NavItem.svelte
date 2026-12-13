<script lang="ts">
  import type { SeccionNavegacion } from '#lib/config/navegacion.js'

  let { seccion, activo = false }: { seccion: SeccionNavegacion; activo?: boolean } = $props()
  let Icono = $derived(seccion.icono)
</script>

{#if seccion.proximamente}
  <button
    type="button"
    disabled
    class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted-foreground opacity-65 disabled:cursor-not-allowed"
    aria-disabled="true"
    title="Próximamente"
  >
    <Icono size={18} strokeWidth={1.8} />
    <span class="flex-1">{seccion.titulo}</span>
    <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
      Próximamente
    </span>
  </button>
{:else}
  <a
    href={seccion.href}
    class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition {activo
      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
      : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}"
    aria-current={activo ? 'page' : undefined}
  >
    <Icono size={18} strokeWidth={1.8} />
    <span class="flex-1">{seccion.titulo}</span>
  </a>
{/if}
