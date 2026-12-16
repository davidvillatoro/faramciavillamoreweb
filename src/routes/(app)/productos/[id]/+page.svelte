<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import { enhance } from '$app/forms'
  import { untrack } from 'svelte'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import PresentacionForm from '#lib/components/PresentacionForm.svelte'
  import ProductoCompletoForm from '#lib/components/ProductoCompletoForm.svelte'
  import SelectorComponentes from '#lib/components/SelectorComponentes.svelte'
  import { mapearPresentacionesEstado } from '#lib/presentaciones-estado.js'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import type { DatosPresentacion } from '#lib/validacion/presentaciones.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type ProductoDetalle = typeof data.producto
  type PresentacionFila = (typeof data.presentaciones)[number]

  function datosVacios(): DatosPresentacion {
    return {
      productoId: data.producto.id,
      tipoPresentacionId: '',
      unidadMedidaId: '',
      precioVenta: 0,
      precioCosto: null,
      codigoBarras: null,
      margenPorcentaje: null,
      stockMinimo: 0,
      activo: true,
    }
  }

  let componentesSeleccionados = $state<string[]>(
    untrack(() => data.componentesSeleccionados.map((componente) => componente.id)),
  )
  let datosNueva = $state<DatosPresentacion>(datosVacios())
  let datosEditar = $state<DatosPresentacion>(datosVacios())
  let presentacionEditando = $state<PresentacionFila | null>(null)
  let presentacionAlternar = $state<PresentacionFila | null>(null)
  let modalEditarAbierto = $state(false)
  let modalConfirmarAbierto = $state(false)
  let modalCompletoAbierto = $state(false)
  let procesando = $state(false)
  let procesandoEditar = $state(false)
  let procesandoAlternar = $state(false)
  let procesandoCompleto = $state(false)
  let formularioAvisado: unknown = null

  let presentacionesParaEdicion = $derived(
    mapearPresentacionesEstado(data.presentaciones, data.inventarios),
  )

  let erroresNueva = $derived(
    form && 'crearPresentacionAbierto' in form && 'errores' in form
      ? form.errores
      : undefined,
  )
  let erroresEditar = $derived(
    form && 'actualizarPresentacionAbierto' in form && 'errores' in form
      ? form.errores
      : undefined,
  )
  let erroresCompleto = $derived(
    form && 'erroresCompleto' in form ? form.erroresCompleto : undefined,
  )
  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)

  $effect(() => {
    if (form && 'crearPresentacionAbierto' in form && form.crearPresentacionAbierto) {
      datosNueva = {
        productoId: form.productoId ?? datosVacios().productoId,
        tipoPresentacionId: form.tipoPresentacionId ?? '',
        unidadMedidaId: form.unidadMedidaId ?? '',
        precioVenta: form.precioVenta ?? 0,
        precioCosto: typeof form.precioCosto === 'number' ? form.precioCosto : null,
        codigoBarras: form.codigoBarras ? form.codigoBarras : null,
        margenPorcentaje: typeof form.margenPorcentaje === 'number'
          ? form.margenPorcentaje
          : null,
        stockMinimo: form.stockMinimo ?? 0,
        activo: form.activo ?? true,
      }
    }
  })

  $effect(() => {
    if (form && 'actualizarPresentacionAbierto' in form && form.actualizarPresentacionAbierto) {
      modalEditarAbierto = true
      datosEditar = {
        productoId: form.productoId ?? datosVacios().productoId,
        tipoPresentacionId: form.tipoPresentacionId ?? '',
        unidadMedidaId: form.unidadMedidaId ?? '',
        precioVenta: form.precioVenta ?? 0,
        precioCosto: typeof form.precioCosto === 'number' ? form.precioCosto : null,
        codigoBarras: form.codigoBarras ? form.codigoBarras : null,
        margenPorcentaje: typeof form.margenPorcentaje === 'number'
          ? form.margenPorcentaje
          : null,
        stockMinimo: form.stockMinimo ?? 0,
        activo: form.activo ?? true,
      }
    }
  })

  $effect(() => {
    if (form && 'actualizarCompletoAbierto' in form && form.actualizarCompletoAbierto) {
      modalCompletoAbierto = true
    }
  })

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form
        mostrarToast(form.exito)
      }
      datosNueva = datosVacios()
      modalEditarAbierto = false
      modalConfirmarAbierto = false
      modalCompletoAbierto = false
      presentacionEditando = null
      presentacionAlternar = null
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalEditarAbierto && !modalConfirmarAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  function abrirEditar(presentacion: PresentacionFila): void {
    presentacionEditando = presentacion
    datosEditar = {
      productoId: data.producto.id,
      tipoPresentacionId: presentacion.tipoPresentacionId,
      unidadMedidaId: presentacion.unidadMedidaId,
      precioVenta: presentacion.precioVenta,
      precioCosto: presentacion.precioCosto ?? null,
      codigoBarras: presentacion.codigoBarras ?? null,
      margenPorcentaje: presentacion.margenPorcentaje ?? null,
      stockMinimo: presentacion.stockMinimo,
      activo: presentacion.activo,
    }
    modalEditarAbierto = true
  }

  function abrirAlternar(presentacion: PresentacionFila): void {
    presentacionAlternar = presentacion
    modalConfirmarAbierto = true
  }

  function buscarCategoria(categoriaId: string | null): string {
    if (!categoriaId) return '—'
    return (
      data.categorias.find((categoria) => categoria.id === categoriaId)?.nombre ??
      '—'
    )
  }

  function buscarLaboratorio(laboratorioId: string | null): string {
    if (!laboratorioId) return '—'
    return (
      data.laboratorios.find((laboratorio) => laboratorio.id === laboratorioId)
        ?.nombre ?? '—'
    )
  }

  function buscarTipo(tipoPresentacionId: string): string {
    return data.tipos.find((tipo) => tipo.id === tipoPresentacionId)?.nombre ?? '—'
  }

  function buscarUnidad(unidadMedidaId: string): string {
    return data.unidades.find((unidad) => unidad.id === unidadMedidaId)?.nombre ?? '—'
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">{formatearTextoVisible(data.producto.nombre)}</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        {data.producto.codigo ?? 'Sin código'}
      </p>
    </div>
    {#if data.puedeModificar}
      <button
        type="button"
        onclick={() => (modalCompletoAbierto = true)}
        class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        <Pencil size={16} strokeWidth={1.8} />
        Editar producto completo
      </button>
    {/if}
  </div>

  <section class="rounded-xl border bg-card p-5 text-sm">
    <h3 class="mb-3 text-base font-semibold">Datos del producto</h3>
    <dl class="grid gap-1 text-sm sm:grid-cols-2">
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">Categoría</dt>
        <dd>{buscarCategoria(data.producto.categoriaId)}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">Laboratorio</dt>
        <dd>{buscarLaboratorio(data.producto.laboratorioId)}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">Requiere receta</dt>
        <dd>{data.producto.requiereReceta ? 'Sí' : 'No'}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">Control especial</dt>
        <dd>{data.producto.controlEspecial ? 'Sí' : 'No'}</dd>
      </div>
      <div class="flex justify-between gap-4">
        <dt class="text-muted-foreground">Servicio</dt>
        <dd>{data.producto.esServicio ? 'Sí' : 'No'}</dd>
      </div>
    </dl>
  </section>

  <section>
    <h3 class="mb-2 text-base font-semibold">Presentaciones</h3>
    <DataTable
      filas={data.presentaciones}
      total={data.presentaciones.length}
      pagina={1}
      totalPaginas={1}
      etiquetaVacio="Sin presentaciones."
    >
      {#snippet encabezado()}
        <th>Tipo</th>
        <th>Unidad</th>
        <th>Precio venta</th>
        <th>Precio costo</th>
        <th>Margen</th>
        <th>Código de barras</th>
        <th>Stock mínimo</th>
        <th>Estado</th>
        <th class="text-right">Acciones</th>
      {/snippet}
      {#snippet fila(presentacion)}
        <td class="font-medium">{buscarTipo(presentacion.tipoPresentacionId)}</td>
        <td class="text-muted-foreground">{buscarUnidad(presentacion.unidadMedidaId)}</td>
        <td class="text-muted-foreground">{presentacion.precioVenta}</td>
        <td class="text-muted-foreground">{presentacion.precioCosto ?? '—'}</td>
        <td class="text-muted-foreground">
          {presentacion.margenPorcentaje !== null ? `${presentacion.margenPorcentaje}%` : '—'}
        </td>
        <td class="text-muted-foreground">{presentacion.codigoBarras ?? '—'}</td>
        <td class="text-muted-foreground">{presentacion.stockMinimo}</td>
        <td><BadgeEstado activo={presentacion.activo} /></td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onclick={() => abrirEditar(presentacion)}
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
              >
                <Pencil size={14} strokeWidth={1.8} />
                Editar
              </button>
              <button
                type="button"
                onclick={() => abrirAlternar(presentacion)}
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {presentacion.activo
                  ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                  : 'hover:bg-accent'}"
              >
                <Power size={14} strokeWidth={1.8} />
                {presentacion.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          {/if}
        </td>
      {/snippet}
    </DataTable>
  </section>

  {#if data.puedeModificar}
    <section>
      <h3 class="mb-2 text-base font-semibold">Componentes</h3>
      <form method="POST" action="?/guardarComponentes">
        <input type="hidden" name="productoId" value={data.producto.id} />
        {#each componentesSeleccionados as componenteId (componenteId)}
          <input type="hidden" name="componenteIds" value={componenteId} />
        {/each}
        <SelectorComponentes
          componentes={data.componentes}
          seleccionados={componentesSeleccionados}
          alCambiar={(ids) => (componentesSeleccionados = ids)}
        />
        <div class="mt-3 flex justify-end">
          <button
            type="submit"
            class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Guardar componentes
          </button>
        </div>
      </form>
    </section>
  {/if}

  {#if data.puedeModificar}
    <form
      method="POST"
      action="?/crearPresentacion"
      use:enhance={() => {
        procesando = true
        return async ({ update }) => {
          procesando = false
          await update()
        }
      }}
    >
      <h3 class="text-base font-semibold">Nueva presentación</h3>
      <PresentacionForm
        datos={datosNueva}
        errores={erroresNueva}
        tipos={data.tipos}
        unidades={data.unidades}
      />
      <div class="flex justify-end gap-2">
        <button
          type="button"
          disabled={procesando}
          onclick={() => (procesando = false)}
          class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={procesando}
          class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {procesando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  {/if}
</div>

<form
  method="POST"
  action="?/actualizarPresentacion"
  use:enhance={() => {
    procesandoEditar = true
    return async ({ update }) => {
      procesandoEditar = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={presentacionEditando?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar presentación"
    descripcion="Actualiza los datos de la presentación."
  >
    <PresentacionForm
      datos={datosEditar}
      errores={erroresEditar}
      tipos={data.tipos}
      unidades={data.unidades}
    />
    {#snippet pie()}
      <button
        type="button"
        disabled={procesandoEditar}
        onclick={() => (modalEditarAbierto = false)}
        class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={procesandoEditar}
        class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {procesandoEditar ? 'Guardando…' : 'Guardar cambios'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form
  method="POST"
  action="?/alternarPresentacion"
  use:enhance={() => {
    procesandoAlternar = true
    return async ({ update }) => {
      procesandoAlternar = false
      modalConfirmarAbierto = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={presentacionAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={presentacionAlternar ? String(!presentacionAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={presentacionAlternar?.activo ? 'Desactivar presentación' : 'Activar presentación'}
    mensaje={`¿Seguro que quieres ${presentacionAlternar?.activo ? 'desactivar' : 'activar'} esta presentación? El registro no se eliminará.`}
    textoConfirmar={presentacionAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={presentacionAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>

<form
  method="POST"
  action="?/actualizarCompleto"
  use:enhance={() => {
    procesandoCompleto = true
    return async ({ update }) => {
      procesandoCompleto = false
      await update()
    }
  }}
>
  <FormularioModal
    bind:abrir={modalCompletoAbierto}
    ancho="amplio"
    titulo="Editar producto"
    descripcion="Producto, presentaciones, lotes y componentes en un solo paso."
  >
    <ProductoCompletoForm
      modo="editar"
      errores={erroresCompleto}
      error={errorGeneral}
      categorias={data.categorias}
      laboratorios={data.laboratorios}
      tipos={data.tipos}
      unidades={data.unidades}
      componentes={data.componentes}
      productoInicial={{
        nombre: formatearTextoVisible(data.producto.nombre),
        descripcion: data.producto.descripcion,
        codigo: data.producto.codigo,
        categoriaId: data.producto.categoriaId,
        laboratorioId: data.producto.laboratorioId,
        requiereReceta: data.producto.requiereReceta,
        controlEspecial: data.producto.controlEspecial,
        esServicio: data.producto.esServicio,
      }}
      presentacionesIniciales={presentacionesParaEdicion}
      componentesIniciales={componentesSeleccionados}
    />

    {#snippet pie()}
      <button
        type="button"
        disabled={procesandoCompleto}
        onclick={() => (modalCompletoAbierto = false)}
        class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={procesandoCompleto}
        class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {procesandoCompleto ? 'Guardando…' : 'Guardar cambios'}
      </button>
    {/snippet}
  </FormularioModal>
</form>
