<script lang="ts">
  import FormularioModal from './FormularioModal.svelte';

  let {
    abrir = $bindable(false),
    titulo,
    mensaje,
    textoConfirmar = 'Confirmar',
    textoCancelar = 'Cancelar',
    peligroso = false,
    confirmando = false,
    tipoBotonConfirmar = 'button',
    alConfirmar,
  }: {
    abrir?: boolean;
    titulo: string;
    mensaje: string;
    textoConfirmar?: string;
    textoCancelar?: string;
    peligroso?: boolean;
    confirmando?: boolean;
    tipoBotonConfirmar?: 'button' | 'submit';
    alConfirmar?: () => void;
  } = $props();

  function cancelar(): void {
    if (!confirmando) {
      abrir = false;
    }
  }
</script>

{#snippet pieModal()}
  <button
    type="button"
    disabled={confirmando}
    onclick={cancelar}
    class="boton boton-secundario"
  >
    {textoCancelar}
  </button>
  <button
    type={tipoBotonConfirmar}
    disabled={confirmando}
    onclick={alConfirmar}
    class="boton {peligroso ? 'boton-peligro' : 'boton-primario'}"
  >
    {confirmando ? 'Procesando…' : textoConfirmar}
  </button>
{/snippet}

<FormularioModal bind:abrir {titulo} pie={pieModal}>
  <p class="text-sm leading-6 text-muted-foreground">{mensaje}</p>
</FormularioModal>
