<script lang="ts">
  import { ESTADOS_LOTE_FORMULARIO, type ErroresLoteFormulario } from '#lib/validacion/inventario.js'

  let {
    errores = {},
    productos,
    productoId = $bindable(''),
  }: {
    errores?: ErroresLoteFormulario
    productos: { id: string; nombre: string }[]
    productoId?: string
  } = $props()

  let numero = $state('')
  let fechaRecepcion = $state(new Date().toISOString().slice(0, 10))
  let fechaVencimiento = $state('')
  let cantidad = $state('')
  let cantidadDisponible = $state('')
  let precioCostoUnitario = $state('')
  let estado = $state<string>('DISPONIBLE')

  function claseCampo(conError: boolean): string {
    return `campo ${conError ? 'campo-con-error' : ''}`
  }

  function alCambiarCantidad(evento: Event): void {
    cantidad = (evento.currentTarget as HTMLInputElement).value
    if (cantidadDisponible === '') {
      cantidadDisponible = cantidad
    }
  }
</script>

<div class="space-y-4">
  <div class="grid gap-4 sm:grid-cols-2">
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
        class={claseCampo(Boolean(errores.numero))}
        placeholder="Ej. LOT-2026-001"
        aria-invalid={errores.numero ? true : undefined}
      />
      {#if errores.numero}
        <p class="campo-error" role="alert">{errores.numero}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="productoId">
        Producto<span class="text-destructive" aria-hidden="true"> *</span>
      </label>
      <select
        id="productoId"
        name="productoId"
        bind:value={productoId}
        required
        class={claseCampo(Boolean(errores.productoId))}
        aria-invalid={errores.productoId ? true : undefined}
      >
        <option value="">Selecciona un producto</option>
        {#each productos as producto (producto.id)}
          <option value={producto.id}>{producto.nombre}</option>
        {/each}
      </select>
      {#if errores.productoId}
        <p class="campo-error" role="alert">{errores.productoId}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="fechaRecepcion">Fecha de recepción</label>
      <input
        id="fechaRecepcion"
        name="fechaRecepcion"
        type="date"
        bind:value={fechaRecepcion}
        class={claseCampo(Boolean(errores.fechaRecepcion))}
        aria-invalid={errores.fechaRecepcion ? true : undefined}
      />
      {#if errores.fechaRecepcion}
        <p class="campo-error" role="alert">{errores.fechaRecepcion}</p>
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
        class={claseCampo(Boolean(errores.fechaVencimiento))}
        aria-invalid={errores.fechaVencimiento ? true : undefined}
      />
      {#if errores.fechaVencimiento}
        <p class="campo-error" role="alert">{errores.fechaVencimiento}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="cantidad">
        Cantidad del lote<span class="text-destructive" aria-hidden="true"> *</span>
      </label>
      <input
        id="cantidad"
        name="cantidad"
        type="number"
        min="0"
        step="1"
        value={cantidad}
        oninput={alCambiarCantidad}
        required
        class="tabular-nums {claseCampo(Boolean(errores.cantidad))}"
        aria-invalid={errores.cantidad ? true : undefined}
      />
      {#if errores.cantidad}
        <p class="campo-error" role="alert">{errores.cantidad}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="cantidadDisponible">Cantidad disponible</label>
      <input
        id="cantidadDisponible"
        name="cantidadDisponible"
        type="number"
        min="0"
        step="1"
        bind:value={cantidadDisponible}
        class="tabular-nums {claseCampo(Boolean(errores.cantidadDisponible))}"
        placeholder="Igual a la cantidad del lote"
        aria-invalid={errores.cantidadDisponible ? true : undefined}
      />
      {#if errores.cantidadDisponible}
        <p class="campo-error" role="alert">{errores.cantidadDisponible}</p>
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
        class="tabular-nums {claseCampo(Boolean(errores.precioCostoUnitario))}"
        placeholder="Opcional"
        aria-invalid={errores.precioCostoUnitario ? true : undefined}
      />
      {#if errores.precioCostoUnitario}
        <p class="campo-error" role="alert">{errores.precioCostoUnitario}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for="estado">Estado</label>
      <select id="estado" name="estado" bind:value={estado} class="campo">
        {#each ESTADOS_LOTE_FORMULARIO as opcion (opcion)}
          <option value={opcion}>{opcion}</option>
        {/each}
      </select>
    </div>
  </div>
</div>
