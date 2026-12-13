<script lang="ts">
  let { mostrarTexto = true }: { mostrarTexto?: boolean } = $props()
</script>

<span class="inline-flex items-center gap-3">
  <img
    src="/logo/villamore.jpeg"
    alt="Logo VillaMore"
    class="h-11 w-11 rounded-xl object-cover shadow-sm ring-1 ring-border"
    width="44"
    height="44"
  />
  {#if mostrarTexto}
    <span class="flex flex-col leading-tight">
      <span class="text-lg font-semibold tracking-tight text-foreground">VillaMore</span>
      <span class="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Farmacia
      </span>
    </span>
  {/if}
</span>
