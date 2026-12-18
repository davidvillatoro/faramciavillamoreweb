<script lang="ts">
  import { untrack } from 'svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import {
    ESTADOS_LOTE_FORMULARIO,
    type ErroresEdicionLoteFormulario,
  } from '#lib/validacion/inventario.js'

  let {
    abrir = $bindable(false),
    lote,
    errores = {},
    error = '',
    procesando = false,
  }: {
    abrir?: boolean
    lote: {
      id: string
      numero: string
      fechaRecepcion: Date | string
      fechaVencimiento: Date | string
      estado: string
      cantidad: number
      cantidadDisponible: number
      nombreProducto: string
    }
    errores?: ErroresEdicionLoteFormulario
    error?: string
    procesando?: boolean
  } = $props()

  const etiquetasEstado: Record<string, string> = {
    DISPONIBLE: 'Disponible',
    RESERVADO: 'Reservado',
    VENDIDO: 'Vendido',
    VENCIDO: 'Vencido',
    DAÑADO: 'Dañado',
    RETIRADO: 'Retirado',
  }

  function aFechaInput(fecha: Date | string): string {
    const valor = new Date(fecha)
    const anio = valor.getFullYear()
    const mes = String(valor.getMonth() + 1).padStart(2, '0')
    const dia = String(valor.getDate()).padStart(2, '0')
    return `${anio}-${mes}-${dia}`
  }

  const loteInicial = untrack(() => lote)
  let fechaRecepcion = $state(aFechaInput(loteInicial.fechaRecepcion))
  let fechaVencimiento = $state(aFechaInput(loteInicial.fechaVencimiento))
  let estado = $state(loteInicial.estado)

  const fechaMinimaVencimiento = $derived.by(() => {
    const [anio, mes, dia] = fechaRecepcion.split('-').map(Number)
    if (!anio || !mes || !dia) return undefined
    const siguiente = new Date(anio, mes - 1, dia + 1)
    const mesSiguiente = String(siguiente.getMonth() + 1).padStart(2, '0')
    const diaSiguiente = String(siguiente.getDate()).padStart(2, '0')
    return `${siguiente.getFullYear()}-${mesSiguiente}-${diaSiguiente}`
  })
</script>

<FormularioModal
  bind:abrir
  titulo="Editar lote"
  descripcion="Corrige las fechas o cambia el estado del lote. Las cantidades se modifican con Ajustar."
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
      <p class="font-semibold text-foreground">{lote.nombreProducto}</p>
      <p class="mt-1 text-xs text-muted-foreground">Lote {lote.numero}</p>
      <p class="mt-2 text-xs text-muted-foreground">
        Cantidades: <strong class="font-semibold text-foreground tabular-nums">{lote.cantidadDisponible}</strong> disponibles de
        <strong class="font-semibold text-foreground tabular-nums">{lote.cantidad}</strong> unidades
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label class="campo-etiqueta" for="fechaRecepcion">Fecha de recepción</label>
        <input
          id="fechaRecepcion"
          name="fechaRecepcion"
          type="date"
          bind:value={fechaRecepcion}
          required
          class="campo {errores.fechaRecepcion ? 'campo-con-error' : ''}"
          aria-invalid={errores.fechaRecepcion ? true : undefined}
        />
        {#if errores.fechaRecepcion}
          <p class="campo-error" role="alert">{errores.fechaRecepcion}</p>
        {/if}
      </div>

      <div>
        <label class="campo-etiqueta" for="fechaVencimiento">Fecha de vencimiento</label>
        <input
          id="fechaVencimiento"
          name="fechaVencimiento"
          type="date"
          min={fechaMinimaVencimiento}
          bind:value={fechaVencimiento}
          required
          class="campo {errores.fechaVencimiento ? 'campo-con-error' : ''}"
          aria-invalid={errores.fechaVencimiento ? true : undefined}
        />
        {#if errores.fechaVencimiento}
          <p class="campo-error" role="alert">{errores.fechaVencimiento}</p>
        {/if}
      </div>
    </div>

    <div>
      <label class="campo-etiqueta" for="estado">Estado</label>
      <select
        id="estado"
        name="estado"
        bind:value={estado}
        class="campo {errores.estado ? 'campo-con-error' : ''}"
        aria-invalid={errores.estado ? true : undefined}
      >
        {#each ESTADOS_LOTE_FORMULARIO as opcion (opcion)}
          <option value={opcion}>{etiquetasEstado[opcion] ?? opcion}</option>
        {/each}
      </select>
      {#if errores.estado}
        <p class="campo-error" role="alert">{errores.estado}</p>
      {/if}
    </div>

    <p class="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
      Si la fecha de vencimiento es futura, el estado <strong class="font-semibold text-foreground">Vencido</strong> se guardará como
      <strong class="font-semibold text-foreground">Disponible</strong>. Si la fecha ya pasó,
      <strong class="font-semibold text-foreground">Disponible</strong> y
      <strong class="font-semibold text-foreground">Reservado</strong> se guardarán como
      <strong class="font-semibold text-foreground">Vencido</strong>.
    </p>

    {#if estado === 'RETIRADO'}
      <p class="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        Al guardar como <strong class="font-semibold text-foreground">Retirado</strong>, el lote dejará de mostrarse en el POS
        y en las alertas de vencidos.
      </p>
    {/if}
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
      {procesando ? 'Guardando…' : 'Guardar cambios'}
    </button>
  {/snippet}
</FormularioModal>
