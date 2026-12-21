<script lang="ts">
  let {
    mostrarTexto = true,
    sobreOscuro = false,
  }: { mostrarTexto?: boolean; sobreOscuro?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-3">
  <img
    src="/logo/villamore.svg"
    alt="Logo VillaMore"
    class="h-10 w-10 rounded-xl object-contain shadow-sm ring-1 {sobreOscuro
      ? 'ring-white/15'
      : 'ring-border'}"
    width="40"
    height="40"
  />
  {#if mostrarTexto}
    <span class="flex flex-col leading-tight">
      <span class="text-[1.0625rem] font-semibold tracking-[-0.02em] {sobreOscuro
        ? 'text-white'
        : 'text-foreground'}">VillaMore</span>
      <span class="mt-0.5 text-[0.625rem] font-semibold tracking-[0.2em] uppercase {sobreOscuro
        ? 'text-sidebar-muted'
        : 'text-muted-foreground'}">
        Farmacia
      </span>
    </span>
  {/if}
</span>
