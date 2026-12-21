<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import { enhance } from '$app/forms'
  import { tick } from 'svelte'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte'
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

  const tonosEstado: Record<string, 'exito' | 'aviso' | 'neutro' | 'peligro' | 'teal'> = {
    DISPONIBLE: 'exito',
    RESERVADO: 'aviso',
    VENDIDO: 'teal',
    VENCIDO: 'peligro',
    DAÑADO: 'peligro',
    RETIRADO: 'neutro',
  }

  function etiquetaEstado(estado: string): string {
    const etiquetas: Record<string, string> = {
      DISPONIBLE: 'Disponible',
      RESERVADO: 'Reservado',
      VENDIDO: 'Vendido',
      VENCIDO: 'Vencido',
      DAÑADO: 'Dañado',
      RETIRADO: 'Retirado',
    }
    return etiquetas[estado] ?? estado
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

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Lotes de inventario</h2>
      <p class="subtitulo-pagina mt-2">
        Lotes registrados y existencias asignadas por presentación.
      </p>
    </div>
    {#if data.puedeModificar}
      <button type="button" onclick={() => (modalAbierto = true)} class="boton boton-primario">
        <Plus size={16} strokeWidth={2} />
        Nueva entrada
      </button>
    {/if}
  </section>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron lotes."
      enlacePagina={enlacePagina}
      columnasEsqueleto={7}
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar lote o producto…" etiqueta="Buscar lote o producto" />
        </div>
        <select
          name="productoId"
          aria-label="Filtrar por producto"
          value={data.productoId ?? ''}
          onchange={enviarAlCambiar}
          class="campo w-auto"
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
          class="campo w-auto"
        >
          <option value="">Todos los estados</option>
          {#each ['DISPONIBLE', 'RESERVADO', 'VENDIDO', 'VENCIDO', 'DAÑADO', 'RETIRADO'] as opcion (opcion)}
            <option value={opcion}>{etiquetaEstado(opcion)}</option>
          {/each}
        </select>
        <select
          name="activo"
          aria-label="Filtrar por activo"
          value={data.activo === null ? '' : data.activo ? '1' : '0'}
          onchange={enviarAlCambiar}
          class="campo w-auto"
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
          class="campo w-auto"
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
        <th>PRE</th>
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
            class="font-mono text-xs text-primary underline-offset-4 hover:underline"
          >
            {lote.numero}
          </a>
        </td>
        <td class="text-muted-foreground">{formatearTextoVisible(lote.nombreProducto)}</td>
        <td class="text-muted-foreground">
          {lote.presentaciones.length > 0
            ? lote.presentaciones.map(formatearTextoVisible).join(', ')
            : '—'}
        </td>
        <td class="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
          {formatearFecha(lote.fechaRecepcion)}
        </td>
        <td class="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
          {formatearFecha(lote.fechaVencimiento)}
        </td>
        <td class="text-muted-foreground tabular-nums">{formatoNumero.format(lote.cantidad)}</td>
        <td class="font-medium text-foreground tabular-nums">
          {formatoNumero.format(lote.cantidadDisponible)}
        </td>
        <td>
          <EtiquetaEstado tono={tonosEstado[lote.estado] ?? 'neutro'} punto>
            {etiquetaEstado(lote.estado)}
          </EtiquetaEstado>
        </td>
        <td><BadgeEstado activo={lote.activo} /></td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end">
              <button
                type="button"
                onclick={() => alternar(lote)}
                class="boton boton-sm {lote.activo ? 'boton-peligro-suave' : 'boton-secundario'}"
              >
                <Power size={14} strokeWidth={1.9} />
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
