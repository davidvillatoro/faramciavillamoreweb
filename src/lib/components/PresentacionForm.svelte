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

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="tipoPresentacionId">Tipo de presentación</label>
    <select
      id="tipoPresentacionId"
      name="tipoPresentacionId"
      value={datos.tipoPresentacionId}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    >
      {#each tipos as tipo (tipo.id)}
        <option value={tipo.id}>{tipo.nombre}</option>
      {/each}
    </select>
    {#if errores?.tipoPresentacionId}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.tipoPresentacionId}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="unidadMedidaId">Unidad de medida</label>
    <select
      id="unidadMedidaId"
      name="unidadMedidaId"
      value={datos.unidadMedidaId}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    >
      {#each unidades as unidad (unidad.id)}
        <option value={unidad.id}>{unidad.nombre}</option>
      {/each}
    </select>
    {#if errores?.unidadMedidaId}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.unidadMedidaId}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="precioVenta">Precio de venta</label>
    <input
      id="precioVenta"
      name="precioVenta"
      type="number"
      step="any"
      value={datos.precioVenta}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
    {#if errores?.precioVenta}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.precioVenta}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="precioCosto">Precio de costo</label>
    <input
      id="precioCosto"
      name="precioCosto"
      type="number"
      step="any"
      value={datos.precioCosto ?? ''}
      placeholder="Opcional"
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
    {#if errores?.precioCosto}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.precioCosto}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="margenPorcentaje">Margen porcentual</label>
    <input
      id="margenPorcentaje"
      name="margenPorcentaje"
      type="number"
      step="any"
      value={datos.margenPorcentaje ?? ''}
      placeholder="Opcional"
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
    {#if errores?.margenPorcentaje}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.margenPorcentaje}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="codigoBarras">Código de barras</label>
    <input
      id="codigoBarras"
      name="codigoBarras"
      type="text"
      maxlength={50}
      value={datos.codigoBarras ?? ''}
      placeholder="Opcional"
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
    {#if errores?.codigoBarras}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.codigoBarras}</p>
    {/if}
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="stockMinimo">Stock mínimo</label>
    <input
      id="stockMinimo"
      name="stockMinimo"
      type="number"
      step="1"
      value={datos.stockMinimo}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    />
    {#if errores?.stockMinimo}
      <p class="text-xs font-medium text-destructive" role="alert">{errores.stockMinimo}</p>
    {/if}
  </div>

  <label class="flex items-center gap-2 text-sm">
  <input
    type="checkbox"
    name="activo"
    value="true"
    checked={datos.activo}
  />
  Activo
</label>
</div>
