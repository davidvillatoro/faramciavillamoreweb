<script lang="ts">
  import Plus from 'lucide-svelte/icons/plus'
  import Trash2 from 'lucide-svelte/icons/trash-2'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import LoteForm from '#lib/components/LoteForm.svelte'
  import type {
    ErroresEntradaFormulario,
  } from '#lib/validacion/inventario.js'

  type FilaPresentacion = {
    presentacionId: string
    cantidad: string
    stockMinimo: string
    precioCosto: string
    ubicacion: string
    ordenFefo: string
  }

  let {
    abrir = $bindable(false),
    productos,
    presentaciones,
    errores = { lote: {}, presentaciones: [] },
    error = '',
    procesando = false,
  }: {
    abrir?: boolean
    productos: { id: string; nombre: string }[]
    presentaciones: { id: string; productoId: string; etiqueta: string }[]
    errores?: ErroresEntradaFormulario
    error?: string
    procesando?: boolean
  } = $props()

  function filaVacia(): FilaPresentacion {
    return {
      presentacionId: '',
      cantidad: '',
      stockMinimo: '0',
      precioCosto: '',
      ubicacion: '',
      ordenFefo: '0',
    }
  }

  let productoId = $state('')
  let filas = $state<FilaPresentacion[]>([filaVacia()])

  const opcionesPresentaciones = $derived(
    presentaciones.filter((presentacion) => presentacion.productoId === productoId),
  )

  $effect(() => {
    productoId
    filas = [filaVacia()]
  })

  const clasesCampo =
    'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2'
</script>

<FormularioModal
  bind:abrir
  titulo="Nueva entrada de inventario"
  descripcion="Registra un lote y asigna existencias a sus presentaciones."
>
  <div class="space-y-5">
    {#if error || Object.keys(errores.lote).length > 0 || errores.presentaciones.length > 0}
      <div
        class="space-y-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        role="alert"
      >
        {#if error}
          <p>{error}</p>
        {/if}
        {#each errores.presentaciones as mensaje (mensaje)}
          <p>{mensaje}</p>
        {/each}
        {#each Object.values(errores.lote) as mensaje (mensaje)}
          <p>{mensaje}</p>
        {/each}
      </div>
    {/if}

    <LoteForm {productos} errores={errores.lote} bind:productoId />

    <section class="space-y-3">
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-sm font-semibold">Presentaciones</h3>
        <button
          type="button"
          disabled={productoId === '' || filas.length >= 20}
          onclick={() => (filas = [...filas, filaVacia()])}
          class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus size={14} strokeWidth={1.8} />
          Agregar
        </button>
      </div>

      <input type="hidden" name="cantidadPresentaciones" value={filas.length} />

      {#each filas as fila, indice (indice)}
        <div class="space-y-3 rounded-lg border p-3">
          <div class="flex items-center justify-between gap-3">
            <span class="text-xs font-medium text-muted-foreground">
              Presentación {indice + 1}
            </span>
            {#if filas.length > 1}
              <button
                type="button"
                aria-label={`Quitar presentación ${indice + 1}`}
                onclick={() => (filas = filas.filter((_, i) => i !== indice))}
                class="rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 size={14} strokeWidth={1.8} />
              </button>
            {/if}
          </div>

          <select
            name={`presentacionId-${indice}`}
            bind:value={fila.presentacionId}
            required
            class={clasesCampo}
          >
            <option value="">Selecciona una presentación</option>
            {#each opcionesPresentaciones as opcion (opcion.id)}
              <option value={opcion.id}>{opcion.etiqueta}</option>
            {/each}
          </select>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="space-y-1.5 text-sm">
              <span class="font-medium">Cantidad</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`cantidad-${indice}`}
                bind:value={fila.cantidad}
                required
                class={clasesCampo}
              />
            </label>
            <label class="space-y-1.5 text-sm">
              <span class="font-medium">Stock mínimo</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`stockMinimo-${indice}`}
                bind:value={fila.stockMinimo}
                class={clasesCampo}
              />
            </label>
            <label class="space-y-1.5 text-sm">
              <span class="font-medium">Costo</span>
              <input
                type="number"
                min="0"
                step="0.01"
                name={`precioCosto-${indice}`}
                bind:value={fila.precioCosto}
                class={clasesCampo}
                placeholder="Opcional"
              />
            </label>
            <label class="space-y-1.5 text-sm">
              <span class="font-medium">Orden FEFO</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`ordenFefo-${indice}`}
                bind:value={fila.ordenFefo}
                class={clasesCampo}
              />
            </label>
            <label class="space-y-1.5 text-sm sm:col-span-2">
              <span class="font-medium">Ubicación</span>
              <input
                type="text"
                name={`ubicacion-${indice}`}
                bind:value={fila.ubicacion}
                class={clasesCampo}
                placeholder="Ej. Estante A-3"
              />
            </label>
          </div>
        </div>
      {/each}
    </section>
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
      disabled={procesando}
      class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {procesando ? 'Guardando…' : 'Guardar entrada'}
    </button>
  {/snippet}
</FormularioModal>
