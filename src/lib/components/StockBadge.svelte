<script lang="ts">
  let {
    disponible,
    stockMinimo,
    mostrarMinimo = true,
  }: {
    disponible: number
    stockMinimo: number
    mostrarMinimo?: boolean
  } = $props()

  let bajoStock = $derived(disponible < stockMinimo)
</script>

<div class="flex flex-wrap items-center gap-2">
  <span
    class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold {bajoStock
      ? 'border-destructive/40 bg-destructive/10 text-destructive'
      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}"
  >
    {disponible}
    {disponible === 1 ? 'unidad' : 'unidades'}
  </span>
  {#if mostrarMinimo}
    <span class="text-xs text-muted-foreground">mín. {stockMinimo}</span>
  {/if}
  {#if bajoStock}
    <span
      class="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"
    >
      Bajo mínimo
    </span>
  {/if}
</div>
