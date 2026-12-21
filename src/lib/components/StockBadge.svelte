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

  let agotado = $derived(disponible <= 0);
  let bajoStock = $derived(!agotado && disponible <= stockMinimo);

  type TonoEstado = 'peligro' | 'aviso' | 'exito';
  let tonoContador: TonoEstado = $derived(agotado ? 'peligro' : bajoStock ? 'aviso' : 'exito');
</script>

<div class="flex flex-wrap items-center gap-2">
  <EtiquetaEstado tono={tonoContador} punto>
    {disponible} {disponible === 1 ? 'unidad' : 'unidades'}
  </EtiquetaEstado>
  {#if mostrarMinimo}
    <span class="text-xs text-muted-foreground">mín. {stockMinimo}</span>
  {/if}
  {#if agotado}
    <EtiquetaEstado tono="peligro">Agotado</EtiquetaEstado>
  {:else if bajoStock}
    <EtiquetaEstado tono="aviso">Stock bajo</EtiquetaEstado>
  {/if}
</div>
