<script lang="ts">
  import Plus from 'lucide-svelte/icons/plus'
  import Trash2 from 'lucide-svelte/icons/trash-2'
  import type {
    ErroresPresentacionCompleta,
    PresentacionEstadoFormulario,
  } from '#lib/validacion/producto-completo.js'

  type CampoPresentacion =
    | 'tipoPresentacionId'
    | 'unidadMedidaId'
    | 'precioVenta'
    | 'precioCosto'
    | 'margenPorcentaje'
    | 'codigoBarras'
    | 'stockMinimo'

  type CampoLote =
    | 'numero'
    | 'fechaVencimiento'
    | 'cantidad'
    | 'precioCostoUnitario'
    | 'ubicacion'
    | 'ordenFefo'

  let {
    presentacion,
    indice,
    tipos,
    unidades,
    errores = {},
    deshabilitarLotes = false,
    puedeQuitar = true,
    alQuitar,
    alCambiar,
    alAgregarLote,
    alQuitarLote,
    alCambiarLote,
  }: {
    presentacion: PresentacionEstadoFormulario
    indice: number
    tipos: { id: string; nombre: string }[]
    unidades: { id: string; nombre: string }[]
    errores?: ErroresPresentacionCompleta
    deshabilitarLotes?: boolean
    puedeQuitar?: boolean
    alQuitar: () => void
    alCambiar: (campo: CampoPresentacion, valor: string) => void
    alAgregarLote: () => void
    alQuitarLote: (indiceLote: number) => void
    alCambiarLote: (indiceLote: number, campo: CampoLote, valor: string) => void
  } = $props()

  const clasesCampo =
    'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2'

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  function id(campo: string): string {
    return `pres-${indice}-${campo}`
  }
</script>

<div class="space-y-4 rounded-xl border bg-card p-4">
  <div class="flex items-center justify-between gap-3">
    <span class="text-sm font-semibold">Presentación {indice + 1}</span>
    {#if puedeQuitar}
      <button
        type="button"
        aria-label={`Quitar presentación ${indice + 1}`}
        onclick={alQuitar}
        class="rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 size={15} strokeWidth={1.8} />
      </button>
    {/if}
  </div>

  <input type="hidden" name={`pres-${indice}-id`} value={presentacion.id ?? ''} />
  <input type="hidden" name={`pres-${indice}-activo`} value={String(presentacion.activo)} />

  <div class="grid gap-3 sm:grid-cols-2">
    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('tipoPresentacionId')}>Tipo de presentación</label>
      <select
        id={id('tipoPresentacionId')}
        name={`pres-${indice}-tipoPresentacionId`}
        value={presentacion.tipoPresentacionId}
        onchange={(evento) => alCambiar('tipoPresentacionId', evento.currentTarget.value)}
        class={clasesCampo}
      >
        <option value="">Selecciona…</option>
        {#each tipos as tipo (tipo.id)}
          <option value={tipo.id}>{tipo.nombre}</option>
        {/each}
      </select>
      {#if errores.tipoPresentacionId}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.tipoPresentacionId}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('unidadMedidaId')}>Unidad de medida</label>
      <select
        id={id('unidadMedidaId')}
        name={`pres-${indice}-unidadMedidaId`}
        value={presentacion.unidadMedidaId}
        onchange={(evento) => alCambiar('unidadMedidaId', evento.currentTarget.value)}
        class={clasesCampo}
      >
        <option value="">Selecciona…</option>
        {#each unidades as unidad (unidad.id)}
          <option value={unidad.id}>{unidad.nombre}</option>
        {/each}
      </select>
      {#if errores.unidadMedidaId}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.unidadMedidaId}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('precioVenta')}>Precio de venta</label>
      <input
        id={id('precioVenta')}
        name={`pres-${indice}-precioVenta`}
        type="number"
        min="0"
        step="0.01"
        value={presentacion.precioVenta}
        oninput={(evento) => alCambiar('precioVenta', evento.currentTarget.value)}
        class={clasesCampo}
      />
      {#if errores.precioVenta}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.precioVenta}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('precioCosto')}>Precio de costo</label>
      <input
        id={id('precioCosto')}
        name={`pres-${indice}-precioCosto`}
        type="number"
        min="0"
        step="0.01"
        value={presentacion.precioCosto}
        oninput={(evento) => alCambiar('precioCosto', evento.currentTarget.value)}
        class={clasesCampo}
        placeholder="Opcional"
      />
      {#if errores.precioCosto}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.precioCosto}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('margenPorcentaje')}>Margen %</label>
      <input
        id={id('margenPorcentaje')}
        name={`pres-${indice}-margenPorcentaje`}
        type="number"
        step="0.01"
        value={presentacion.margenPorcentaje}
        oninput={(evento) => alCambiar('margenPorcentaje', evento.currentTarget.value)}
        class={clasesCampo}
        placeholder="Opcional"
      />
      {#if errores.margenPorcentaje}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.margenPorcentaje}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('codigoBarras')}>Código de barras</label>
      <input
        id={id('codigoBarras')}
        name={`pres-${indice}-codigoBarras`}
        type="text"
        maxlength={50}
        value={presentacion.codigoBarras}
        oninput={(evento) => alCambiar('codigoBarras', evento.currentTarget.value)}
        class={clasesCampo}
        placeholder="Opcional"
      />
      {#if errores.codigoBarras}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.codigoBarras}</p>
      {/if}
    </div>

    <div class="space-y-1.5">
      <label class="text-sm font-medium" for={id('stockMinimo')}>Stock mínimo</label>
      <input
        id={id('stockMinimo')}
        name={`pres-${indice}-stockMinimo`}
        type="number"
        min="0"
        step="1"
        value={presentacion.stockMinimo}
        oninput={(evento) => alCambiar('stockMinimo', evento.currentTarget.value)}
        class={clasesCampo}
      />
      {#if errores.stockMinimo}
        <p class="text-xs font-medium text-destructive" role="alert">{errores.stockMinimo}</p>
      {/if}
    </div>
  </div>

  {#if presentacion.lotesExistentes.length > 0}
    <div class="space-y-2 rounded-lg border bg-accent/30 p-3">
      <p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lotes existentes</p>
      <ul class="space-y-1 text-sm">
        {#each presentacion.lotesExistentes as lote (lote.inventarioId)}
          <li class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-medium">{lote.numero}</span>
            <span class="text-xs text-muted-foreground">
              {formatoFecha.format(new Date(lote.fechaVencimiento))} · {lote.cantidad} uds.
              {lote.ubicacion ? `· ${lote.ubicacion}` : ''}
            </span>
          </li>
        {/each}
      </ul>
      <p class="text-xs text-muted-foreground">Stock actual: {presentacion.stockActual} unidades.</p>
    </div>
  {/if}

  <div class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Lotes nuevos
      </p>
      <button
        type="button"
        disabled={deshabilitarLotes}
        onclick={alAgregarLote}
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Plus size={13} strokeWidth={1.8} />
        Agregar lote
      </button>
    </div>

    {#if deshabilitarLotes && presentacion.lotesNuevos.length === 0}
      <p class="text-xs text-muted-foreground">
        Los productos de servicio no admiten lotes ni inventario.
      </p>
    {/if}

    <input type="hidden" name={`pres-${indice}-loteNuevoCount`} value={presentacion.lotesNuevos.length} />

    {#each presentacion.lotesNuevos as lote, j (lote.clave)}
      <div class="space-y-2 rounded-lg border border-dashed p-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">Lote {j + 1}</span>
          <button
            type="button"
            aria-label={`Quitar lote ${j + 1}`}
            onclick={() => alQuitarLote(j)}
            class="rounded-lg p-1 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 size={13} strokeWidth={1.8} />
          </button>
        </div>

        <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label class="space-y-1 text-xs">
            <span class="font-medium">Número</span>
            <input
              type="text"
              name={`pres-${indice}-lote-${j}-numero`}
              value={lote.numero}
              oninput={(evento) => alCambiarLote(j, 'numero', evento.currentTarget.value)}
              class={clasesCampo}
            />
            {#if errores.lotesNuevos?.[j]?.numero}
              <span class="block font-medium text-destructive" role="alert">{errores.lotesNuevos[j].numero}</span>
            {/if}
          </label>

          <label class="space-y-1 text-xs">
            <span class="font-medium">Vencimiento</span>
            <input
              type="date"
              name={`pres-${indice}-lote-${j}-fechaVencimiento`}
              value={lote.fechaVencimiento}
              oninput={(evento) => alCambiarLote(j, 'fechaVencimiento', evento.currentTarget.value)}
              class={clasesCampo}
            />
            {#if errores.lotesNuevos?.[j]?.fechaVencimiento}
              <span class="block font-medium text-destructive" role="alert">{errores.lotesNuevos[j].fechaVencimiento}</span>
            {/if}
          </label>

          <label class="space-y-1 text-xs">
            <span class="font-medium">Cantidad</span>
            <input
              type="number"
              min="1"
              step="1"
              name={`pres-${indice}-lote-${j}-cantidad`}
              value={lote.cantidad}
              oninput={(evento) => alCambiarLote(j, 'cantidad', evento.currentTarget.value)}
              class={clasesCampo}
            />
            {#if errores.lotesNuevos?.[j]?.cantidad}
              <span class="block font-medium text-destructive" role="alert">{errores.lotesNuevos[j].cantidad}</span>
            {/if}
          </label>

          <label class="space-y-1 text-xs">
            <span class="font-medium">Costo unitario</span>
            <input
              type="number"
              min="0"
              step="0.01"
              name={`pres-${indice}-lote-${j}-precioCostoUnitario`}
              value={lote.precioCostoUnitario}
              oninput={(evento) => alCambiarLote(j, 'precioCostoUnitario', evento.currentTarget.value)}
              class={clasesCampo}
              placeholder="Opcional"
            />
            {#if errores.lotesNuevos?.[j]?.precioCostoUnitario}
              <span class="block font-medium text-destructive" role="alert">{errores.lotesNuevos[j].precioCostoUnitario}</span>
            {/if}
          </label>

          <label class="space-y-1 text-xs">
            <span class="font-medium">Ubicación</span>
            <input
              type="text"
              name={`pres-${indice}-lote-${j}-ubicacion`}
              value={lote.ubicacion}
              oninput={(evento) => alCambiarLote(j, 'ubicacion', evento.currentTarget.value)}
              class={clasesCampo}
              placeholder="Opcional"
            />
          </label>

          <label class="space-y-1 text-xs">
            <span class="font-medium">Orden FEFO</span>
            <input
              type="number"
              min="0"
              step="1"
              name={`pres-${indice}-lote-${j}-ordenFefo`}
              value={lote.ordenFefo}
              oninput={(evento) => alCambiarLote(j, 'ordenFefo', evento.currentTarget.value)}
              class={clasesCampo}
            />
            {#if errores.lotesNuevos?.[j]?.ordenFefo}
              <span class="block font-medium text-destructive" role="alert">{errores.lotesNuevos[j].ordenFefo}</span>
            {/if}
          </label>
        </div>
      </div>
    {/each}
  </div>
</div>
