<script lang="ts">
  import type { Snippet } from 'svelte';

  type TonoEtiqueta = 'neutro' | 'exito' | 'aviso' | 'peligro' | 'teal';

  let {
    tono = 'neutro',
    punto = false,
    clase = '',
    children,
  }: {
    tono?: TonoEtiqueta;
    punto?: boolean;
    clase?: string;
    children?: Snippet;
  } = $props();

  const clasesTono: Record<TonoEtiqueta, string> = {
    neutro: 'badge-neutro',
    exito: 'badge-exito',
    aviso: 'badge-aviso',
    peligro: 'badge-peligro',
    teal: 'badge-teal',
  };
</script>

<span class="badge-base {clasesTono[tono]} {clase}">
  {#if punto}
    <span class="badge-punto" aria-hidden="true"></span>
  {/if}
  {@render children?.()}
</span>
