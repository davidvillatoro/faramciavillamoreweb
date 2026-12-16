<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import { enhance } from '$app/forms'
  import ArrowLeft from 'lucide-svelte/icons/arrow-left'
  import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal'
  import AjusteInventarioModal from '#lib/components/AjusteInventarioModal.svelte'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import type { ErroresAjusteFormulario } from '#lib/validacion/inventario.js'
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

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  let modalAbierto = $state(false)
  let ajustando = $state<InventarioFila | null>(null)
  let procesando = $state(false)
  let formularioAvisado: unknown = null

  let errores = $derived(
    form && 'errores' in form
      ? (form.errores as ErroresAjusteFormulario)
      : {},
  )
  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)

  $effect(() => {
    if (form && 'ajusteAbierto' in form && form.ajusteAbierto) {
      const id = 'inventarioId' in form ? String(form.inventarioId) : ''
      ajustando = data.inventarios.find((fila) => fila.id === id) ?? ajustando
      modalAbierto = true
    }
  })

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form
        mostrarToast(form.exito)
      }
      modalAbierto = false
      ajustando = null
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  function abrirAjuste(fila: InventarioFila): void {
    ajustando = fila
    modalAbierto = true
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <a
        href="/inventario/lotes"
        class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft size={15} strokeWidth={1.8} />
        Volver a lotes
      </a>
      <h2 class="mt-2 text-lg font-semibold text-foreground">Lote {data.lote.numero}</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Existencias asignadas del lote y ajustes disponibles.
      </p>
    </div>
  </div>

  <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="rounded-xl border bg-card p-4">
      <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Producto</p>
      <p class="mt-2 text-sm font-semibold">{nombreProducto}</p>
    </div>
    <div class="rounded-xl border bg-card p-4">
      <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Recepción</p>
      <p class="mt-2 text-sm font-semibold">{formatearFecha(data.lote.fechaRecepcion)}</p>
    </div>
    <div class="rounded-xl border bg-card p-4">
      <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Vencimiento</p>
      <p class="mt-2 text-sm font-semibold">{formatearFecha(data.lote.fechaVencimiento)}</p>
    </div>
    <div class="rounded-xl border bg-card p-4">
      <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">Disponible</p>
      <p class="mt-2 text-sm font-semibold">{data.lote.cantidadDisponible}</p>
      <p class="mt-1 text-xs text-muted-foreground">de {data.lote.cantidad} unidades</p>
    </div>
  </section>

  <DataTable
    filas={data.inventarios}
    total={data.inventarios.length}
    etiquetaVacio="Este lote no tiene inventario asignado."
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
      <td class="font-medium">{formatearTextoVisible(fila.nombreTipoPresentacion)}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(fila.nombreProducto)}</td>
      <td class="text-muted-foreground">{fila.codigoBarras ?? '—'}</td>
      <td class="font-semibold">{fila.cantidad}</td>
      <td class="text-muted-foreground">{fila.stockMinimo}</td>
      <td class="text-muted-foreground">{fila.ubicacion ?? '—'}</td>
      <td class="text-muted-foreground">{fila.ordenFefo}</td>
      <td><BadgeEstado activo={fila.activo} /></td>
      <td>
        {#if data.puedeModificar}
          <div class="flex justify-end">
            <button
              type="button"
              onclick={() => abrirAjuste(fila)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
            >
              <SlidersHorizontal size={14} strokeWidth={1.8} />
              Ajustar
            </button>
          </div>
        {/if}
      </td>
    {/snippet}
  </DataTable>
</div>

<form
  method="POST"
  action="?/ajustar"
  use:enhance={() => {
    procesando = true
    return async ({ update }) => {
      procesando = false
      await update()
    }
  }}
>
  {#if ajustando}
    <AjusteInventarioModal
      bind:abrir={modalAbierto}
      inventario={ajustando}
      {errores}
      error={errorGeneral}
      procesando={procesando}
    />
  {/if}
</form>
