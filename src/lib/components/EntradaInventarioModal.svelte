<script lang="ts">
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import type { ErroresEntradaFormulario } from '#lib/validacion/inventario.js'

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

  let productoId = $state('')
  let presentacionId = $state('')
  let numero = $state('')
  let fechaVencimiento = $state('')
  let cantidad = $state('')
  let precioCostoUnitario = $state('')

  const opcionesPresentaciones = $derived(
    presentaciones.filter((presentacion) => presentacion.productoId === productoId),
  )

  const fechaRecepcionHoy = new Date().toISOString().slice(0, 10)

  $effect(() => {
    productoId
    presentacionId = ''
  })

  function claseCampo(conError: boolean): string {
    return `campo ${conError ? 'campo-con-error' : ''}`
  }
</script>

<FormularioModal
  bind:abrir
  titulo="Nueva entrada de inventario"
  descripcion="Registra el lote y la cantidad que ingresa para una presentación."
>
  <div class="space-y-4">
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

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label class="campo-etiqueta" for="productoId">
          Producto<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <select
          id="productoId"
          name="productoId"
          bind:value={productoId}
          required
          class={claseCampo(Boolean(errores.lote.productoId))}
          aria-invalid={errores.lote.productoId ? true : undefined}
        >
          <option value="">Selecciona un producto</option>
          {#each productos as producto (producto.id)}
            <option value={producto.id}>{producto.nombre}</option>
          {/each}
        </select>
        {#if errores.lote.productoId}
          <p class="campo-error" role="alert">{errores.lote.productoId}</p>
        {/if}
      </div>

      <div>
        <label class="campo-etiqueta" for="presentacionId-0">
          Presentación<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <select
          id="presentacionId-0"
          name="presentacionId-0"
          bind:value={presentacionId}
          required
          disabled={productoId === ''}
          class={claseCampo(false)}
        >
          <option value="">{productoId === '' ? 'Selecciona primero un producto' : 'Selecciona una presentación'}</option>
          {#each opcionesPresentaciones as opcion (opcion.id)}
            <option value={opcion.id}>{opcion.etiqueta}</option>
          {/each}
        </select>
      </div>

      <div>
        <label class="campo-etiqueta" for="numero">
          Número de lote<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <input
          id="numero"
          name="numero"
          type="text"
          bind:value={numero}
          required
          class={claseCampo(Boolean(errores.lote.numero))}
          placeholder="Ej. LOT-2026-001"
          aria-invalid={errores.lote.numero ? true : undefined}
        />
        {#if errores.lote.numero}
          <p class="campo-error" role="alert">{errores.lote.numero}</p>
        {/if}
      </div>

      <div>
        <label class="campo-etiqueta" for="fechaVencimiento">
          Fecha de vencimiento<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <input
          id="fechaVencimiento"
          name="fechaVencimiento"
          type="date"
          bind:value={fechaVencimiento}
          required
          class={claseCampo(Boolean(errores.lote.fechaVencimiento))}
          aria-invalid={errores.lote.fechaVencimiento ? true : undefined}
        />
        {#if errores.lote.fechaVencimiento}
          <p class="campo-error" role="alert">{errores.lote.fechaVencimiento}</p>
        {/if}
      </div>

      <div>
        <label class="campo-etiqueta" for="cantidad">
          Cantidad a ingresar<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <input
          id="cantidad"
          name="cantidad"
          type="number"
          min="0"
          step="1"
          bind:value={cantidad}
          required
          class="tabular-nums {claseCampo(Boolean(errores.lote.cantidad))}"
          aria-invalid={errores.lote.cantidad ? true : undefined}
        />
        {#if errores.lote.cantidad}
          <p class="campo-error" role="alert">{errores.lote.cantidad}</p>
        {/if}
      </div>

      <div>
        <label class="campo-etiqueta" for="precioCostoUnitario">Costo unitario</label>
        <input
          id="precioCostoUnitario"
          name="precioCostoUnitario"
          type="number"
          min="0"
          step="0.01"
          bind:value={precioCostoUnitario}
          class="tabular-nums {claseCampo(Boolean(errores.lote.precioCostoUnitario))}"
          placeholder="Opcional"
          aria-invalid={errores.lote.precioCostoUnitario ? true : undefined}
        />
        {#if errores.lote.precioCostoUnitario}
          <p class="campo-error" role="alert">{errores.lote.precioCostoUnitario}</p>
        {/if}
      </div>
    </div>

    <input type="hidden" name="fechaRecepcion" value={fechaRecepcionHoy} />
    <input type="hidden" name="cantidadDisponible" value={cantidad} />
    <input type="hidden" name="estado" value="DISPONIBLE" />
    <input type="hidden" name="cantidadPresentaciones" value="1" />
    <input type="hidden" name="cantidad-0" value={cantidad} />
    <input type="hidden" name="stockMinimo-0" value="0" />
    <input type="hidden" name="precioCosto-0" value={precioCostoUnitario} />
    <input type="hidden" name="ubicacion-0" value="" />
    <input type="hidden" name="ordenFefo-0" value="0" />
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
