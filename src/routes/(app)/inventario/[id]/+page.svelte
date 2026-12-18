<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import { enhance } from '$app/forms'
  import ArrowLeft from 'lucide-svelte/icons/arrow-left'
  import Pencil from 'lucide-svelte/icons/pencil'
  import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal'
  import AjusteInventarioModal from '#lib/components/AjusteInventarioModal.svelte'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import EditarLoteModal from '#lib/components/EditarLoteModal.svelte'
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import type {
    ErroresAjusteFormulario,
    ErroresEdicionLoteFormulario,
  } from '#lib/validacion/inventario.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type InventarioFila = (typeof data.inventarios)[number]

  let nombreProducto = $derived(
    data.inventarios[0]?.nombreProducto ?? data.lote.productoId,
  )

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const formatoFechaHora = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const tonosEstado: Record<string, 'exito' | 'aviso' | 'neutro' | 'peligro' | 'teal'> = {
    DISPONIBLE: 'exito',
    RESERVADO: 'aviso',
    VENDIDO: 'teal',
    VENCIDO: 'peligro',
    DAÑADO: 'peligro',
    RETIRADO: 'neutro',
  }

  const etiquetasEstado: Record<string, string> = {
    DISPONIBLE: 'Disponible',
    RESERVADO: 'Reservado',
    VENDIDO: 'Vendido',
    VENCIDO: 'Vencido',
    DAÑADO: 'Dañado',
    RETIRADO: 'Retirado',
  }

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  function formatearFechaHora(fecha: Date | string): string {
    return formatoFechaHora.format(new Date(fecha))
  }

  function textoCambio(cantidadAnterior: number, cantidadNueva: number): string {
    const diferencia = cantidadNueva - cantidadAnterior
    return diferencia > 0 ? `+${diferencia}` : `${diferencia}`
  }

  let modalAjusteAbierto = $state(false)
  let modalEdicionAbierto = $state(false)
  let ajustando = $state<InventarioFila | null>(null)
  let procesandoAjuste = $state(false)
  let procesandoEdicion = $state(false)
  let erroresAjuste = $state<ErroresAjusteFormulario>({})
  let errorAjuste = $state<string | undefined>(undefined)
  let erroresEdicion = $state<ErroresEdicionLoteFormulario>({})
  let errorEdicion = $state<string | undefined>(undefined)
  let formularioAvisado: unknown = null

  $effect(() => {
    if (!form || formularioAvisado === form) return

    if ('ajusteAbierto' in form && form.ajusteAbierto) {
      formularioAvisado = form
      erroresAjuste =
        'errores' in form ? (form.errores as ErroresAjusteFormulario) : {}
      errorAjuste = 'error' in form ? form.error : undefined
      const id = 'inventarioId' in form ? String(form.inventarioId) : ''
      ajustando = data.inventarios.find((fila) => fila.id === id) ?? ajustando
      modalAjusteAbierto = true
      return
    }

    if ('edicionAbierta' in form && form.edicionAbierta) {
      formularioAvisado = form
      erroresEdicion =
        'errores' in form ? (form.errores as ErroresEdicionLoteFormulario) : {}
      errorEdicion = 'error' in form ? form.error : undefined
      modalEdicionAbierto = true
      return
    }

    if ('exito' in form && form.exito) {
      formularioAvisado = form
      mostrarToast(form.exito)
      modalAjusteAbierto = false
      modalEdicionAbierto = false
      ajustando = null
      erroresAjuste = {}
      errorAjuste = undefined
      erroresEdicion = {}
      errorEdicion = undefined
    }
  })

  function abrirAjuste(fila: InventarioFila): void {
    erroresAjuste = {}
    errorAjuste = undefined
    ajustando = fila
    modalAjusteAbierto = true
  }

  function abrirEdicion(): void {
    erroresEdicion = {}
    errorEdicion = undefined
    modalEdicionAbierto = true
  }
</script>

<div class="space-y-6">
  <section class="flex flex-wrap items-start justify-between gap-4">
    <div>
      <a
        href="/inventario/lotes"
        class="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-140 hover:text-foreground"
      >
        <ArrowLeft size={15} strokeWidth={1.9} />
        Volver a lotes
      </a>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <h2 class="titulo-pagina">Lote {data.lote.numero}</h2>
        <EtiquetaEstado tono={tonosEstado[data.lote.estado] ?? 'neutro'} punto>
          {etiquetasEstado[data.lote.estado] ?? data.lote.estado}
        </EtiquetaEstado>
      </div>
      <p class="subtitulo-pagina mt-2">
        Existencias asignadas del lote y ajustes disponibles.
      </p>
    </div>
    {#if data.puedeModificar}
      <button
        type="button"
        onclick={abrirEdicion}
        class="boton boton-secundario"
      >
        <Pencil size={15} strokeWidth={1.9} />
        Editar lote
      </button>
    {/if}
  </section>

  <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="tarjeta p-4">
      <p class="text-xs font-medium text-muted-foreground">Producto</p>
      <p class="mt-2 text-sm font-semibold text-foreground">{formatearTextoVisible(nombreProducto)}</p>
    </div>
    <div class="tarjeta p-4">
      <p class="text-xs font-medium text-muted-foreground">Recepción</p>
      <p class="mt-2 text-sm font-semibold text-foreground tabular-nums">
        {formatearFecha(data.lote.fechaRecepcion)}
      </p>
    </div>
    <div class="tarjeta p-4">
      <p class="text-xs font-medium text-muted-foreground">Vencimiento</p>
      <p class="mt-2 text-sm font-semibold text-foreground tabular-nums">
        {formatearFecha(data.lote.fechaVencimiento)}
      </p>
    </div>
    <div class="tarjeta p-4">
      <p class="text-xs font-medium text-muted-foreground">Disponible</p>
      <p class="mt-2 text-xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">
        {data.lote.cantidadDisponible}
      </p>
      <p class="mt-1.5 text-xs text-muted-foreground">de {data.lote.cantidad} unidades</p>
    </div>
  </section>

  <DataTable
    filas={data.inventarios}
    total={data.inventarios.length}
    titulo="Existencias del lote"
    etiquetaVacio="Este lote no tiene inventario asignado."
    columnasEsqueleto={6}
  >
    {#snippet encabezado()}
      <th>Presentación</th>
      <th>Producto</th>
      <th>Código de barras</th>
      <th>Cantidad</th>
      <th>Mínimo</th>
      <th>Ubicación</th>
      <th>Orden FEFO</th>
      <th>Activo</th>
      <th class="text-right">Acciones</th>
    {/snippet}

    {#snippet fila(fila)}
      <td class="font-medium text-foreground">{formatearTextoVisible(fila.nombreTipoPresentacion)}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(fila.nombreProducto)}</td>
      <td class="font-mono text-xs text-muted-foreground">{fila.codigoBarras ?? '—'}</td>
      <td class="font-semibold text-foreground tabular-nums">{fila.cantidad}</td>
      <td class="text-muted-foreground tabular-nums">{fila.stockMinimo}</td>
      <td class="text-muted-foreground">{fila.ubicacion ?? '—'}</td>
      <td class="text-muted-foreground tabular-nums">{fila.ordenFefo}</td>
      <td><BadgeEstado activo={fila.activo} /></td>
      <td>
        {#if data.puedeModificar}
          <div class="flex justify-end">
            <button
              type="button"
              onclick={() => abrirAjuste(fila)}
              class="boton boton-secundario boton-sm"
            >
              <SlidersHorizontal size={14} strokeWidth={1.9} />
              Ajustar
            </button>
          </div>
        {/if}
      </td>
    {/snippet}
  </DataTable>

  <DataTable
    filas={data.ajustes}
    total={data.ajustes.length}
    titulo="Historial de ajustes"
    etiquetaVacio="Este lote no tiene ajustes registrados."
    columnasEsqueleto={7}
  >
    {#snippet encabezado()}
      <th>Fecha y hora</th>
      <th>Producto</th>
      <th>Presentación</th>
      <th>Tipo</th>
      <th>Cambio</th>
      <th>Antes → Después</th>
      <th>Motivo</th>
      <th>Usuario</th>
    {/snippet}

    {#snippet fila(ajuste)}
      {@const esAumento = ajuste.cantidadNueva > ajuste.cantidadAnterior}
      <td class="text-muted-foreground whitespace-nowrap">{formatearFechaHora(ajuste.createdAt)}</td>
      <td class="font-medium text-foreground">{formatearTextoVisible(ajuste.nombreProducto)}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(ajuste.nombreTipoPresentacion)}</td>
      <td class="font-medium text-foreground">{esAumento ? 'Aumento' : 'Merma'}</td>
      <td class="font-semibold text-foreground tabular-nums">
        {textoCambio(ajuste.cantidadAnterior, ajuste.cantidadNueva)}
      </td>
      <td class="text-muted-foreground tabular-nums">
        {ajuste.cantidadAnterior} → {ajuste.cantidadNueva}
      </td>
      <td class="text-muted-foreground">{ajuste.motivo ?? '—'}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(ajuste.nombreUsuario)}</td>
    {/snippet}
  </DataTable>
</div>

<form
  method="POST"
  action="?/ajustar"
  use:enhance={() => {
    procesandoAjuste = true
    return async ({ update }) => {
      procesandoAjuste = false
      await update()
    }
  }}
>
  {#if ajustando}
    <AjusteInventarioModal
      bind:abrir={modalAjusteAbierto}
      inventario={ajustando}
      errores={erroresAjuste}
      error={errorAjuste}
      procesando={procesandoAjuste}
    />
  {/if}
</form>

<form
  method="POST"
  action="?/actualizarLote"
  use:enhance={() => {
    procesandoEdicion = true
    return async ({ update }) => {
      procesandoEdicion = false
      await update()
    }
  }}
>
  {#if modalEdicionAbierto}
    <EditarLoteModal
      bind:abrir={modalEdicionAbierto}
      lote={{
        id: data.lote.id,
        numero: data.lote.numero,
        fechaRecepcion: data.lote.fechaRecepcion,
        fechaVencimiento: data.lote.fechaVencimiento,
        estado: data.lote.estado,
        cantidad: data.lote.cantidad,
        cantidadDisponible: data.lote.cantidadDisponible,
        nombreProducto,
      }}
      errores={erroresEdicion}
      error={errorEdicion}
      procesando={procesandoEdicion}
    />
  {/if}
</form>
