<script lang="ts">
  import type { Snippet } from 'svelte';
  import ModalBase from './ModalBase.svelte';

  let {
    abrir = $bindable(false),
    titulo,
    descripcion = '',
    ancho = 'normal',
    pie,
    children,
  }: {
    abrir?: boolean;
    titulo: string;
    descripcion?: string;
    ancho?: 'normal' | 'mediano' | 'amplio' | 'extra';
    pie?: Snippet;
    children?: Snippet;
  } = $props();

  function cerrar(): void {
    abrir = false;
  }
</script>

{#snippet piePorDefecto()}
  <button type="button" onclick={cerrar} class="boton boton-secundario">Cancelar</button>
{/snippet}

<ModalBase abierto={abrir} {titulo} {descripcion} {ancho} alCerrar={cerrar} pie={pie ?? piePorDefecto}>
  {@render children?.()}
</ModalBase>
