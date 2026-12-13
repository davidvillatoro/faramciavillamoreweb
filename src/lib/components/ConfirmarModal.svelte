<script lang="ts">
  import FormularioModal from './FormularioModal.svelte'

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
    abrir?: boolean
    titulo: string
    mensaje: string
    textoConfirmar?: string
    textoCancelar?: string
    peligroso?: boolean
    confirmando?: boolean
    tipoBotonConfirmar?: 'button' | 'submit'
    alConfirmar?: () => void
  } = $props()

  function cancelar(): void {
    if (!confirmando) {
      abrir = false
    }
  }
</script>

{#snippet pieModal()}
  <button
    type="button"
    disabled={confirmando}
    onclick={cancelar}
    class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
  >
    {textoCancelar}
  </button>
  <button
    type={tipoBotonConfirmar}
    disabled={confirmando}
    onclick={alConfirmar}
    class="rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 {peligroso
      ? 'bg-destructive text-destructive-foreground hover:opacity-90'
      : 'bg-primary text-primary-foreground hover:opacity-90'}"
  >
    {confirmando ? 'Procesando…' : textoConfirmar}
  </button>
{/snippet}

<FormularioModal bind:abrir {titulo} pie={pieModal}>
  <p class="text-sm leading-6 text-muted-foreground">{mensaje}</p>
</FormularioModal>
