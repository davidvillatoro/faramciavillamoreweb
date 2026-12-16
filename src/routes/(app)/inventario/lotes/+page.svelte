<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import { enhance } from '$app/forms'
  import { tick } from 'svelte'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import Buscador from '#lib/components/Buscador.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import EntradaInventarioModal from '#lib/components/EntradaInventarioModal.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import type { ErroresEntradaFormulario } from '#lib/validacion/inventario.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type Fila = (typeof data.filas)[number]

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const formatoNumero = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 })

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  const clasesEstado: Record<string, string> = {
    DISPONIBLE:
      'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    RESERVADO: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    VENDIDO: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    VENCIDO: 'border-destructive/40 bg-destructive/10 text-destructive',
    DAÑADO: 'border-destructive/40 bg-destructive/10 text-destructive',
    RETIRADO: 'border-muted bg-muted text-muted-foreground',
  }

  const erroresVacios: ErroresEntradaFormulario = { lote: {}, presentaciones: [] }

  let terminoBusqueda = $state('')
  let modalAbierto = $state(false)
  let procesandoEntrada = $state(false)
  let procesandoAlternar = $state(false)
  let loteAlternar = $state<Fila | null>(null)
  let formularioAvisado: unknown = null

  let errores = $derived(
    form && 'errores' in form
      ? (form.errores as ErroresEntradaFormulario)
      : erroresVacios,
  )
  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  $effect(() => {
    if (form && 'entradaAbierto' in form && form.entradaAbierto) {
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
      loteAlternar = null
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  function enlacePagina(pagina: number): string {
    const parametros = new URLSearchParams()

    if (data.busqueda) parametros.set('q', data.busqueda)
    if (data.productoId) parametros.set('productoId', data.productoId)
    if (data.estado) parametros.set('estado', data.estado)
    if (data.activo !== null) parametros.set('activo', data.activo ? '1' : '0')
    if (data.vencenEnDias !== null) parametros.set('vencenEnDias', String(data.vencenEnDias))
    parametros.set('pagina', String(pagina))

    return `?${parametros.toString()}`
  }

  function enviarAlCambiar(evento: Event): void {
    const formulario = (evento.currentTarget as HTMLInputElement | HTMLSelectElement)
      .form
    formulario?.requestSubmit()
  }

  async function alternar(lote: Fila): Promise<void> {
    loteAlternar = lote
    await tick()
    const formulario = document.getElementById('form-alternar-lote') as HTMLFormElement | null
    formulario?.requestSubmit()
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">Lotes de inventario</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Lotes registrados y existencias asignadas por presentación.
      </p>
    </div>
    {#if data.puedeModificar}
      <button
        type="button"
        onclick={() => (modalAbierto = true)}
        class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        <Plus size={16} strokeWidth={1.8} />
        Nueva entrada
      </button>
    {/if}
  </div>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron lotes."
      enlacePagina={enlacePagina}
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar lote o producto…" etiqueta="Buscar" />
        </div>
        <select
          name="productoId"
          aria-label="Filtrar por producto"
          value={data.productoId ?? ''}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Todos los productos</option>
          {#each data.productos as producto (producto.id)}
            <option value={producto.id}>{formatearTextoVisible(producto.nombre)}</option>
          {/each}
        </select>
        <select
          name="estado"
          aria-label="Filtrar por estado"
          value={data.estado ?? ''}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Todos los estados</option>
          {#each ['DISPONIBLE', 'RESERVADO', 'VENDIDO', 'VENCIDO', 'DAÑADO', 'RETIRADO'] as opcion (opcion)}
            <option value={opcion}>{opcion}</option>
          {/each}
        </select>
        <select
          name="activo"
          aria-label="Filtrar por activo"
          value={data.activo === null ? '' : data.activo ? '1' : '0'}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Todos</option>
          <option value="1">Activos</option>
          <option value="0">Inactivos</option>
        </select>
        <select
          name="vencenEnDias"
          aria-label="Próximos a vencer"
          value={data.vencenEnDias === null ? '' : String(data.vencenEnDias)}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Cualquier vencimiento</option>
          <option value="7">Vencen en 7 días</option>
          <option value="30">Vencen en 30 días</option>
          <option value="60">Vencen en 60 días</option>
        </select>
      {/snippet}

      {#snippet encabezado()}
        <th>Lote</th>
        <th>Producto</th>
        <th>Recepción</th>
        <th>Vencimiento</th>
        <th>Cantidad</th>
        <th>Disponible</th>
        <th>Estado</th>
        <th>Activo</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(lote)}
        <td class="font-medium">
          <a
            href={`/inventario/${lote.id}`}
            class="text-primary underline-offset-2 transition hover:underline"
          >
            {lote.numero}
          </a>
        </td>
        <td class="text-muted-foreground">{lote.nombreProducto}</td>
        <td class="whitespace-nowrap text-muted-foreground">{formatearFecha(lote.fechaRecepcion)}</td>
        <td class="whitespace-nowrap text-muted-foreground">{formatearFecha(lote.fechaVencimiento)}</td>
        <td class="text-muted-foreground">{formatoNumero.format(lote.cantidad)}</td>
        <td class="text-muted-foreground">{formatoNumero.format(lote.cantidadDisponible)}</td>
        <td>
          <span class="inline-flex rounded-full border px-2.5 py-1 text-xs font-medium {clasesEstado[lote.estado] ?? ''}">
            {lote.estado}
          </span>
        </td>
        <td><BadgeEstado activo={lote.activo} /></td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end">
              <button
                type="button"
                onclick={() => alternar(lote)}
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {lote.activo
                  ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                  : 'hover:bg-accent'}"
              >
                <Power size={14} strokeWidth={1.8} />
                {lote.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          {/if}
        </td>
      {/snippet}
    </DataTable>
  </form>
</div>

<form
  id="form-alternar-lote"
  method="POST"
  action="?/alternarActivo"
  use:enhance={() => {
    procesandoAlternar = true
    return async ({ update }) => {
      procesandoAlternar = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={loteAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={loteAlternar ? String(!loteAlternar.activo) : ''}
  />
</form>

<form
  method="POST"
  action="?/crearEntrada"
  use:enhance={() => {
    procesandoEntrada = true
    return async ({ update }) => {
      procesandoEntrada = false
      await update()
    }
  }}
>
  <EntradaInventarioModal
    bind:abrir={modalAbierto}
    productos={data.productos}
    presentaciones={data.presentaciones}
    {errores}
    error={errorGeneral}
    procesando={procesandoEntrada}
  />
</form>
