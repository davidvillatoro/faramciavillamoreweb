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

  const clasesCampo = 'campo'
</script>

<FormularioModal
  bind:abrir
  titulo="Nueva entrada de inventario"
  descripcion="Registra un lote y asigna existencias a sus presentaciones."
>
  <div class="space-y-5">
    {#if error || Object.keys(errores.lote).length > 0 || errores.presentaciones.length > 0}
      <div
        class="space-y-1 rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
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
        <h3 class="seccion-titulo">Presentaciones</h3>
        <button
          type="button"
          disabled={productoId === '' || filas.length >= 20}
          onclick={() => (filas = [...filas, filaVacia()])}
          class="boton boton-secundario boton-sm"
        >
          <Plus size={14} strokeWidth={1.9} />
          Agregar
        </button>
      </div>

      <input type="hidden" name="cantidadPresentaciones" value={filas.length} />

      {#each filas as fila, indice (indice)}
        <div class="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
          <div class="flex items-center justify-between gap-3">
            <span class="text-xs font-semibold text-muted-foreground">
              Presentación {indice + 1}
            </span>
            {#if filas.length > 1}
              <button
                type="button"
                aria-label={`Quitar presentación ${indice + 1}`}
                title="Quitar presentación"
                onclick={() => (filas = filas.filter((_, i) => i !== indice))}
                class="boton boton-fantasma boton-icono boton-sm hover:bg-destructive-soft hover:text-destructive"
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
            aria-label={`Presentación ${indice + 1}`}
          >
            <option value="">Selecciona una presentación</option>
            {#each opcionesPresentaciones as opcion (opcion.id)}
              <option value={opcion.id}>{opcion.etiqueta}</option>
            {/each}
          </select>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="campo-etiqueta">Cantidad</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`cantidad-${indice}`}
                bind:value={fila.cantidad}
                required
                class="campo tabular-nums"
              />
            </label>
            <label class="block">
              <span class="campo-etiqueta">Stock mínimo</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`stockMinimo-${indice}`}
                bind:value={fila.stockMinimo}
                class="campo tabular-nums"
              />
            </label>
            <label class="block">
              <span class="campo-etiqueta">Costo</span>
              <input
                type="number"
                min="0"
                step="0.01"
                name={`precioCosto-${indice}`}
                bind:value={fila.precioCosto}
                class="campo tabular-nums"
                placeholder="Opcional"
              />
            </label>
            <label class="block">
              <span class="campo-etiqueta">Orden FEFO</span>
              <input
                type="number"
                min="0"
                step="1"
                name={`ordenFefo-${indice}`}
                bind:value={fila.ordenFefo}
                class="campo tabular-nums"
              />
            </label>
            <label class="block sm:col-span-2">
              <span class="campo-etiqueta">Ubicación</span>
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
      class="boton boton-secundario"
    >
      Cancelar
    </button>
    <button type="submit" disabled={procesando} class="boton boton-primario">
      {procesando ? 'Guardando…' : 'Guardar entrada'}
    </button>
  {/snippet}
</FormularioModal>
