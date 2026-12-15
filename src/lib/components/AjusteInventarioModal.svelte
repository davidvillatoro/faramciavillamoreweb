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

  const cantidadNumero = $derived(Number(cantidad))
  const resultado = $derived(
    Number.isInteger(cantidadNumero) && cantidadNumero > 0
      ? tipo === 'aumento'
        ? inventario.cantidad + cantidadNumero
        : inventario.cantidad - cantidadNumero
      : inventario.cantidad,
  )
  const resultadoNegativo = $derived(resultado < 0)

  const clasesCampo =
    'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2'
</script>

<FormularioModal
  bind:abrir
  titulo="Ajustar inventario"
  descripcion="Registra una corrección de existencias con su motivo."
>
  <div class="space-y-4">
    {#if error || Object.keys(errores).length > 0}
      <div
        class="space-y-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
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

    <div class="rounded-lg border bg-accent/40 p-3 text-sm">
      <p class="font-medium">{inventario.nombreProducto} · {inventario.nombreTipoPresentacion}</p>
      <p class="mt-1 text-xs text-muted-foreground">Lote {inventario.numeroLote}</p>
      <p class="mt-2 text-xs text-muted-foreground">
        Cantidad actual: <strong class="font-semibold text-foreground">{inventario.cantidad}</strong>
      </p>
    </div>

    <input type="hidden" name="inventarioId" value={inventario.id} />

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for="tipo">Tipo de ajuste</label>
      <select id="tipo" name="tipo" bind:value={tipo} class={clasesCampo}>
        <option value="aumento">Aumento</option>
        <option value="disminucion">Disminución</option>
      </select>
      {#if errores.tipo}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.tipo}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for="cantidad">Cantidad</label>
      <input
        id="cantidad"
        name="cantidad"
        type="number"
        min="1"
        step="1"
        bind:value={cantidad}
        required
        class={clasesCampo}
        placeholder="Unidades a ajustar"
        aria-invalid={errores.cantidad ? true : undefined}
      />
      {#if errores.cantidad}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.cantidad}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for="motivo">Motivo</label>
      <textarea
        id="motivo"
        name="motivo"
        rows="3"
        bind:value={motivo}
        required
        class={clasesCampo}
        placeholder="Ej. Merma por daño, conteo físico, corrección"
        aria-invalid={errores.motivo ? true : undefined}
      ></textarea>
      {#if errores.motivo}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.motivo}</p>
      {/if}
    </div>

    <p class="text-sm {resultadoNegativo ? 'font-medium text-destructive' : 'text-muted-foreground'}">
      Cantidad resultante: <strong class="font-semibold">{resultado}</strong>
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
      class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
    >
      Cancelar
    </button>
    <button
      type="submit"
      disabled={procesando || resultadoNegativo}
      class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {procesando ? 'Ajustando…' : 'Aplicar ajuste'}
    </button>
  {/snippet}
</FormularioModal>
