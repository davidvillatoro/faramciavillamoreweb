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

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  function id(campo: string): string {
    return `pres-${indice}-${campo}`
  }

  function claseCampo(conError: string | undefined): string {
    return `campo ${conError ? 'campo-con-error' : ''}`.trim()
  }
</script>

<div class="space-y-4 rounded-xl border border-border bg-card p-4">
  <div class="flex items-center justify-between gap-3">
    <span class="text-sm font-semibold text-foreground">Presentación {indice + 1}</span>
    {#if puedeQuitar}
      <button
        type="button"
        aria-label={`Quitar presentación ${indice + 1}`}
        title="Quitar presentación"
        onclick={alQuitar}
        class="boton boton-fantasma boton-sm boton-icono hover:bg-destructive-soft hover:text-destructive"
      >
        <Trash2 size={15} strokeWidth={1.8} />
      </button>
    {/if}
  </div>

  <input type="hidden" name={`pres-${indice}-id`} value={presentacion.id ?? ''} />
  <input type="hidden" name={`pres-${indice}-activo`} value={String(presentacion.activo)} />

  <div class="grid gap-3 sm:grid-cols-2">
    <div>
      <label class="campo-etiqueta" for={id('tipoPresentacionId')}>Tipo de presentación</label>
      <select
        id={id('tipoPresentacionId')}
        name={`pres-${indice}-tipoPresentacionId`}
        value={presentacion.tipoPresentacionId}
        onchange={(evento) => alCambiar('tipoPresentacionId', evento.currentTarget.value)}
        class={claseCampo(errores.tipoPresentacionId)}
        aria-invalid={errores.tipoPresentacionId ? true : undefined}
      >
        <option value="">Selecciona…</option>
        {#each tipos as tipo (tipo.id)}
          <option value={tipo.id}>{tipo.nombre}</option>
        {/each}
      </select>
      {#if errores.tipoPresentacionId}
        <p class="campo-error" role="alert">{errores.tipoPresentacionId}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('unidadMedidaId')}>Unidad de medida</label>
      <select
        id={id('unidadMedidaId')}
        name={`pres-${indice}-unidadMedidaId`}
        value={presentacion.unidadMedidaId}
        onchange={(evento) => alCambiar('unidadMedidaId', evento.currentTarget.value)}
        class={claseCampo(errores.unidadMedidaId)}
        aria-invalid={errores.unidadMedidaId ? true : undefined}
      >
        <option value="">Selecciona…</option>
        {#each unidades as unidad (unidad.id)}
          <option value={unidad.id}>{unidad.nombre}</option>
        {/each}
      </select>
      {#if errores.unidadMedidaId}
        <p class="campo-error" role="alert">{errores.unidadMedidaId}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('precioVenta')}>Precio de venta</label>
      <input
        id={id('precioVenta')}
        name={`pres-${indice}-precioVenta`}
        type="number"
        min="0"
        step="0.01"
        value={presentacion.precioVenta}
        oninput={(evento) => alCambiar('precioVenta', evento.currentTarget.value)}
        class="campo tabular-nums {errores.precioVenta ? 'campo-con-error' : ''}"
        aria-invalid={errores.precioVenta ? true : undefined}
      />
      {#if errores.precioVenta}
        <p class="campo-error" role="alert">{errores.precioVenta}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('precioCosto')}>Precio de costo</label>
      <input
        id={id('precioCosto')}
        name={`pres-${indice}-precioCosto`}
        type="number"
        min="0"
        step="0.01"
        value={presentacion.precioCosto}
        oninput={(evento) => alCambiar('precioCosto', evento.currentTarget.value)}
        class="campo tabular-nums {errores.precioCosto ? 'campo-con-error' : ''}"
        placeholder="Opcional"
        aria-invalid={errores.precioCosto ? true : undefined}
      />
      {#if errores.precioCosto}
        <p class="campo-error" role="alert">{errores.precioCosto}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('margenPorcentaje')}>Margen %</label>
      <input
        id={id('margenPorcentaje')}
        name={`pres-${indice}-margenPorcentaje`}
        type="number"
        step="0.01"
        value={presentacion.margenPorcentaje}
        oninput={(evento) => alCambiar('margenPorcentaje', evento.currentTarget.value)}
        class="campo tabular-nums {errores.margenPorcentaje ? 'campo-con-error' : ''}"
        placeholder="Opcional"
        aria-invalid={errores.margenPorcentaje ? true : undefined}
      />
      {#if errores.margenPorcentaje}
        <p class="campo-error" role="alert">{errores.margenPorcentaje}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('codigoBarras')}>Código de barras</label>
      <input
        id={id('codigoBarras')}
        name={`pres-${indice}-codigoBarras`}
        type="text"
        maxlength={50}
        value={presentacion.codigoBarras}
        oninput={(evento) => alCambiar('codigoBarras', evento.currentTarget.value)}
        class={claseCampo(errores.codigoBarras)}
        placeholder="Opcional"
        aria-invalid={errores.codigoBarras ? true : undefined}
      />
      {#if errores.codigoBarras}
        <p class="campo-error" role="alert">{errores.codigoBarras}</p>
      {/if}
    </div>

    <div>
      <label class="campo-etiqueta" for={id('stockMinimo')}>Stock mínimo</label>
      <input
        id={id('stockMinimo')}
        name={`pres-${indice}-stockMinimo`}
        type="number"
        min="0"
        step="1"
        value={presentacion.stockMinimo}
        oninput={(evento) => alCambiar('stockMinimo', evento.currentTarget.value)}
        class="campo tabular-nums {errores.stockMinimo ? 'campo-con-error' : ''}"
        aria-invalid={errores.stockMinimo ? true : undefined}
      />
      {#if errores.stockMinimo}
        <p class="campo-error" role="alert">{errores.stockMinimo}</p>
      {/if}
    </div>
  </div>

  {#if presentacion.lotesExistentes.length > 0}
    <div class="space-y-2 rounded-xl border border-border bg-secondary/40 p-3.5">
      <p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lotes existentes</p>
      <ul class="space-y-1.5 text-sm">
        {#each presentacion.lotesExistentes as lote (lote.inventarioId)}
          <li class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-medium text-foreground">{lote.numero}</span>
            <span class="text-xs text-muted-foreground tabular-nums">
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
        class="boton boton-secundario boton-sm"
      >
        <Plus size={14} strokeWidth={1.8} />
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
      <div class="space-y-3 rounded-xl border border-dashed border-input p-3.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lote {j + 1}</span>
          <button
            type="button"
            aria-label={`Quitar lote ${j + 1}`}
            title="Quitar lote"
            onclick={() => alQuitarLote(j)}
            class="boton boton-fantasma boton-sm boton-icono hover:bg-destructive-soft hover:text-destructive"
          >
            <Trash2 size={14} strokeWidth={1.8} />
          </button>
        </div>

        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-numero`}>Número</label>
            <input
              id={`pres-${indice}-lote-${j}-numero`}
              type="text"
              name={`pres-${indice}-lote-${j}-numero`}
              value={lote.numero}
              oninput={(evento) => alCambiarLote(j, 'numero', evento.currentTarget.value)}
              class={claseCampo(errores.lotesNuevos?.[j]?.numero)}
              aria-invalid={errores.lotesNuevos?.[j]?.numero ? true : undefined}
            />
            {#if errores.lotesNuevos?.[j]?.numero}
              <p class="campo-error" role="alert">{errores.lotesNuevos[j].numero}</p>
            {/if}
          </div>

          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-fechaVencimiento`}>
              Vencimiento
            </label>
            <input
              id={`pres-${indice}-lote-${j}-fechaVencimiento`}
              type="date"
              name={`pres-${indice}-lote-${j}-fechaVencimiento`}
              value={lote.fechaVencimiento}
              oninput={(evento) => alCambiarLote(j, 'fechaVencimiento', evento.currentTarget.value)}
              class={claseCampo(errores.lotesNuevos?.[j]?.fechaVencimiento)}
              aria-invalid={errores.lotesNuevos?.[j]?.fechaVencimiento ? true : undefined}
            />
            {#if errores.lotesNuevos?.[j]?.fechaVencimiento}
              <p class="campo-error" role="alert">{errores.lotesNuevos[j].fechaVencimiento}</p>
            {/if}
          </div>

          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-cantidad`}>Cantidad</label>
            <input
              id={`pres-${indice}-lote-${j}-cantidad`}
              type="number"
              min="1"
              step="1"
              name={`pres-${indice}-lote-${j}-cantidad`}
              value={lote.cantidad}
              oninput={(evento) => alCambiarLote(j, 'cantidad', evento.currentTarget.value)}
              class="campo tabular-nums {errores.lotesNuevos?.[j]?.cantidad ? 'campo-con-error' : ''}"
              aria-invalid={errores.lotesNuevos?.[j]?.cantidad ? true : undefined}
            />
            {#if errores.lotesNuevos?.[j]?.cantidad}
              <p class="campo-error" role="alert">{errores.lotesNuevos[j].cantidad}</p>
            {/if}
          </div>

          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-precioCostoUnitario`}>
              Costo unitario
            </label>
            <input
              id={`pres-${indice}-lote-${j}-precioCostoUnitario`}
              type="number"
              min="0"
              step="0.01"
              name={`pres-${indice}-lote-${j}-precioCostoUnitario`}
              value={lote.precioCostoUnitario}
              oninput={(evento) => alCambiarLote(j, 'precioCostoUnitario', evento.currentTarget.value)}
              class="campo tabular-nums {errores.lotesNuevos?.[j]?.precioCostoUnitario ? 'campo-con-error' : ''}"
              placeholder="Opcional"
              aria-invalid={errores.lotesNuevos?.[j]?.precioCostoUnitario ? true : undefined}
            />
            {#if errores.lotesNuevos?.[j]?.precioCostoUnitario}
              <p class="campo-error" role="alert">{errores.lotesNuevos[j].precioCostoUnitario}</p>
            {/if}
          </div>

          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-ubicacion`}>Ubicación</label>
            <input
              id={`pres-${indice}-lote-${j}-ubicacion`}
              type="text"
              name={`pres-${indice}-lote-${j}-ubicacion`}
              value={lote.ubicacion}
              oninput={(evento) => alCambiarLote(j, 'ubicacion', evento.currentTarget.value)}
              class="campo"
              placeholder="Opcional"
            />
          </div>

          <div>
            <label class="campo-etiqueta" for={`pres-${indice}-lote-${j}-ordenFefo`}>Orden FEFO</label>
            <input
              id={`pres-${indice}-lote-${j}-ordenFefo`}
              type="number"
              min="0"
              step="1"
              name={`pres-${indice}-lote-${j}-ordenFefo`}
              value={lote.ordenFefo}
              oninput={(evento) => alCambiarLote(j, 'ordenFefo', evento.currentTarget.value)}
              class="campo tabular-nums {errores.lotesNuevos?.[j]?.ordenFefo ? 'campo-con-error' : ''}"
              aria-invalid={errores.lotesNuevos?.[j]?.ordenFefo ? true : undefined}
            />
            {#if errores.lotesNuevos?.[j]?.ordenFefo}
              <p class="campo-error" role="alert">{errores.lotesNuevos[j].ordenFefo}</p>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>
