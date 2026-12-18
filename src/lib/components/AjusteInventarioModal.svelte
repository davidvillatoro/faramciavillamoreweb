<script lang="ts">
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import type { ErroresAjusteFormulario } from '#lib/validacion/inventario.js'

  let {
    abrir = $bindable(false),
    inventario,
    errores = {},
    error = '',
    procesando = false,
  }: {
    abrir?: boolean
    inventario: {
      id: string
      cantidad: number
      nombreProducto: string
      nombreTipoPresentacion: string
      numeroLote: string
    }
    errores?: ErroresAjusteFormulario
    error?: string
    procesando?: boolean
  } = $props()

  let tipo = $state('aumento')
  let cantidad = $state('')
  let motivo = $state('')

  $effect(() => {
    if (tipo === 'aumento') {
      motivo = ''
    }
  })

  const cantidadNumero = $derived(Number(cantidad))
  const resultado = $derived(
    Number.isInteger(cantidadNumero) && cantidadNumero > 0
      ? tipo === 'aumento'
        ? inventario.cantidad + cantidadNumero
        : inventario.cantidad - cantidadNumero
      : inventario.cantidad,
  )
  const resultadoNegativo = $derived(resultado < 0)

  const clasesCampo = 'campo'
</script>

<FormularioModal
  bind:abrir
  titulo="Ajustar inventario"
  descripcion="Registra una corrección de existencias. En mermas se solicita el motivo."
>
  <div class="space-y-4">
    {#if error || Object.keys(errores).length > 0}
      <div
        class="space-y-1 rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
        role="alert"
      >
        {#if error}
          <p>{error}</p>
        {/if}
        {#each Object.values(errores) as mensaje (mensaje)}
          <p>{mensaje}</p>
        {/each}
      </div>
    {/if}

    <div class="rounded-xl border border-primary/20 bg-accent p-3.5 text-sm">
      <p class="font-semibold text-foreground">
        {inventario.nombreProducto} · {inventario.nombreTipoPresentacion}
      </p>
      <p class="mt-1 text-xs text-muted-foreground">Lote {inventario.numeroLote}</p>
      <p class="mt-2 text-xs text-muted-foreground">
        Cantidad actual: <strong class="font-semibold text-foreground tabular-nums">{inventario.cantidad}</strong>
      </p>
    </div>

    <input type="hidden" name="inventarioId" value={inventario.id} />

    <div>
      <label class="campo-etiqueta" for="tipo">Tipo de ajuste</label>
      <select id="tipo" name="tipo" bind:value={tipo} class={clasesCampo}>
        <option value="aumento">Aumento</option>
        <option value="disminucion">Disminución</option>
      </select>
      {#if errores.tipo}
        <p class="campo-error" role="alert">{errores.tipo}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="cantidad">Cantidad</label>
      <input
        id="cantidad"
        data-autofocus
        name="cantidad"
        type="number"
        min="1"
        step="1"
        bind:value={cantidad}
        required
        class="campo tabular-nums {errores.cantidad ? 'campo-con-error' : ''}"
        placeholder="Unidades a ajustar"
        aria-invalid={errores.cantidad ? true : undefined}
      />
      {#if errores.cantidad}
        <p class="campo-error" role="alert">{errores.cantidad}</p>
      {/if}
    </div>

    {#if tipo === 'disminucion'}
      <div>
        <label class="campo-etiqueta" for="motivo">Motivo de la merma</label>
        <textarea
          id="motivo"
          name="motivo"
          rows="3"
          bind:value={motivo}
          required
          class="campo {errores.motivo ? 'campo-con-error' : ''}"
          placeholder="Ej. Merma por daño, conteo físico, corrección"
          aria-invalid={errores.motivo ? true : undefined}
        ></textarea>
        {#if errores.motivo}
          <p class="campo-error" role="alert">{errores.motivo}</p>
        {/if}
      </div>
    {/if}

    <p class="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-sm {resultadoNegativo ? 'font-medium text-destructive' : 'text-muted-foreground'}">
      Cantidad resultante: <strong class="font-semibold text-foreground tabular-nums">{resultado}</strong>
      {#if resultadoNegativo}
        — no se puede disminuir por debajo de cero
      {/if}
    </p>
  </div>

  {#snippet pie()}
    <button
      type="button"
      disabled={procesando}
      onclick={() => (abrir = false)}
      class="boton boton-secundario"
    >
      Cancelar
    </button>
    <button
      type="submit"
      disabled={procesando || resultadoNegativo}
      class="boton boton-primario"
    >
      {procesando ? 'Ajustando…' : 'Aplicar ajuste'}
    </button>
  {/snippet}
</FormularioModal>
