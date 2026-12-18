<script lang="ts">
  import type { DatosPresentacion } from '#lib/validacion/presentaciones.js'

  let {
    datos,
    errores,
    tipos,
    unidades,
  }: {
    datos: DatosPresentacion
    errores?: Partial<Record<keyof DatosPresentacion, string>>
    tipos: { id: string; nombre: string }[]
    unidades: { id: string; nombre: string }[]
  } = $props()
</script>

<div class="space-y-4">
  <input type="hidden" name="productoId" value={datos.productoId} />

  <div>
    <label class="campo-etiqueta" for="tipoPresentacionId">Tipo de presentación</label>
    <select
      id="tipoPresentacionId"
      name="tipoPresentacionId"
      value={datos.tipoPresentacionId}
      class="campo {errores?.tipoPresentacionId ? 'campo-con-error' : ''}"
    >
      {#each tipos as tipo (tipo.id)}
        <option value={tipo.id}>{tipo.nombre}</option>
      {/each}
    </select>
    {#if errores?.tipoPresentacionId}
      <p class="campo-error" role="alert">{errores.tipoPresentacionId}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="unidadMedidaId">Unidad de medida</label>
    <select
      id="unidadMedidaId"
      name="unidadMedidaId"
      value={datos.unidadMedidaId}
      class="campo {errores?.unidadMedidaId ? 'campo-con-error' : ''}"
    >
      {#each unidades as unidad (unidad.id)}
        <option value={unidad.id}>{unidad.nombre}</option>
      {/each}
    </select>
    {#if errores?.unidadMedidaId}
      <p class="campo-error" role="alert">{errores.unidadMedidaId}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="precioVenta">Precio de venta</label>
    <input
      id="precioVenta"
      name="precioVenta"
      type="number"
      step="any"
      value={datos.precioVenta}
      class="campo tabular-nums {errores?.precioVenta ? 'campo-con-error' : ''}"
    />
    {#if errores?.precioVenta}
      <p class="campo-error" role="alert">{errores.precioVenta}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="precioCosto">Precio de costo</label>
    <input
      id="precioCosto"
      name="precioCosto"
      type="number"
      step="any"
      value={datos.precioCosto ?? ''}
      placeholder="Opcional"
      class="campo tabular-nums {errores?.precioCosto ? 'campo-con-error' : ''}"
    />
    {#if errores?.precioCosto}
      <p class="campo-error" role="alert">{errores.precioCosto}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="margenPorcentaje">Margen porcentual</label>
    <input
      id="margenPorcentaje"
      name="margenPorcentaje"
      type="number"
      step="any"
      value={datos.margenPorcentaje ?? ''}
      placeholder="Opcional"
      class="campo tabular-nums {errores?.margenPorcentaje ? 'campo-con-error' : ''}"
    />
    {#if errores?.margenPorcentaje}
      <p class="campo-error" role="alert">{errores.margenPorcentaje}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="codigoBarras">Código de barras</label>
    <input
      id="codigoBarras"
      name="codigoBarras"
      type="text"
      maxlength={50}
      value={datos.codigoBarras ?? ''}
      placeholder="Opcional"
      class="campo {errores?.codigoBarras ? 'campo-con-error' : ''}"
    />
    {#if errores?.codigoBarras}
      <p class="campo-error" role="alert">{errores.codigoBarras}</p>
    {/if}
  </div>

  <div>
    <label class="campo-etiqueta" for="stockMinimo">Stock mínimo</label>
    <input
      id="stockMinimo"
      name="stockMinimo"
      type="number"
      step="1"
      value={datos.stockMinimo}
      class="campo tabular-nums {errores?.stockMinimo ? 'campo-con-error' : ''}"
    />
    {#if errores?.stockMinimo}
      <p class="campo-error" role="alert">{errores.stockMinimo}</p>
    {/if}
  </div>

  <label class="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
    <input
      type="checkbox"
      name="activo"
      value="true"
      checked={datos.activo}
      class="size-4 rounded border-input accent-primary"
    />
    Activo
  </label>
</div>
