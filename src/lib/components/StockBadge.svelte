<script lang="ts">
  import EtiquetaEstado from './EtiquetaEstado.svelte';

  let {
    disponible,
    stockMinimo,
    mostrarMinimo = true,
  }: {
    disponible: number;
    stockMinimo: number;
    mostrarMinimo?: boolean;
  } = $props();

  let bajoStock = $derived(disponible <= stockMinimo);
</script>

<div class="flex flex-wrap items-center gap-2">
  <EtiquetaEstado tono={bajoStock ? 'peligro' : 'exito'} punto>
    {disponible} {disponible === 1 ? 'unidad' : 'unidades'}
  </EtiquetaEstado>
  {#if mostrarMinimo}
    <span class="text-xs text-muted-foreground">mín. {stockMinimo}</span>
  {/if}
  {#if bajoStock}
    <EtiquetaEstado tono="peligro">Stock bajo</EtiquetaEstado>
  {/if}
</div>
