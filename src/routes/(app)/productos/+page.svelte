<script lang="ts">
  import { enhance } from '$app/forms'
  import { tick } from 'svelte'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import BuscadorProductos from '#lib/components/BuscadorProductos.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import ProductoCompletoForm from '#lib/components/ProductoCompletoForm.svelte'
  import { mapearPresentacionesEstado } from '#lib/presentaciones-estado.js'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type ProductoFila = (typeof data.filas)[number]

  type EdicionCargada = {
    producto: {
      id: string
      nombre: string
      descripcion: string | null
      codigo: string | null
      categoriaId: string | null
      laboratorioId: string | null
      requiereReceta: boolean
      controlEspecial: boolean
      esServicio: boolean
    }
    presentaciones: Parameters<typeof mapearPresentacionesEstado>[0]
    inventarios: Parameters<typeof mapearPresentacionesEstado>[1]
    componentes: string[]
  }

  function enlacePagina(pagina: number): string {
    const parametros = new URLSearchParams()

    if (data.busqueda) parametros.set('q', data.busqueda)
    if (data.mostrarInactivos) parametros.set('mostrarInactivos', '1')
    if (data.filtroRequiereReceta) parametros.set('filtroRequiereReceta', '1')
    if (data.filtroControlEspecial) parametros.set('filtroControlEspecial', '1')
    if (data.filtroEsServicio) parametros.set('filtroEsServicio', '1')
    if (data.categoriaId) parametros.set('categoriaId', data.categoriaId)
    if (data.laboratorioId) parametros.set('laboratorioId', data.laboratorioId)
    if (data.orden === 'desc') parametros.set('orden', 'desc')
    parametros.set('pagina', String(pagina))

    return `?${parametros.toString()}`
  }

  let terminoBusqueda = $state('')
  let terminoBusquedaPos = $state('')
  let modalCrearAbierto = $state(false)
  let modalEditarAbierto = $state(false)
  let modalConfirmarAbierto = $state(false)
  let productoAlternar = $state<ProductoFila | null>(null)
  let idEditar = $state('')
  let edicionCargada = $state<EdicionCargada | null>(null)
  let procesandoCrear = $state(false)
  let procesandoEditar = $state(false)
  let procesandoAlternar = $state(false)
  let formularioAvisado: unknown = null

  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)
  let erroresCrear = $derived(
    form && 'crearCompletoAbierto' in form && 'erroresCompleto' in form
      ? form.erroresCompleto
      : undefined,
  )
  let erroresEditar = $derived(
    form && 'actualizarCompletoAbierto' in form && 'erroresCompleto' in form
      ? form.erroresCompleto
      : undefined,
  )

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  $effect(() => {
    terminoBusquedaPos = data.busquedaPos
  })

  $effect(() => {
    if (form && 'crearCompletoAbierto' in form && form.crearCompletoAbierto) {
      modalCrearAbierto = true
    }
  })

  $effect(() => {
    if (form && 'actualizarCompletoAbierto' in form && form.actualizarCompletoAbierto) {
      modalEditarAbierto = true
    }
  })

  $effect(() => {
    if (form && 'editarAbierto' in form && form.editarAbierto && 'productoEnEdicion' in form) {
      edicionCargada = {
        producto: form.productoEnEdicion,
        presentaciones: form.presentacionesEnEdicion ?? [],
        inventarios: form.inventariosEnEdicion ?? [],
        componentes: form.componentesEnEdicion ?? [],
      }
      modalEditarAbierto = true
    }
  })

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form
        mostrarToast(form.exito)
      }
      modalCrearAbierto = false
      modalEditarAbierto = false
      modalConfirmarAbierto = false
      productoAlternar = null
      edicionCargada = null
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalCrearAbierto && !modalEditarAbierto && !modalConfirmarAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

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

  function abrirCrear(): void {
    modalCrearAbierto = true
  }

  async function abrirEditar(producto: ProductoFila): Promise<void> {
    idEditar = producto.id
    await tick()
    const formulario = document.getElementById('form-preparar-edicion') as HTMLFormElement | null
    formulario?.requestSubmit()
  }

  function abrirAlternar(producto: ProductoFila): void {
    productoAlternar = producto
    modalConfirmarAbierto = true
  }

  function enviarAlCambiar(evento: Event): void {
    const formulario = (evento.currentTarget as HTMLInputElement | HTMLSelectElement)
      .form
    formulario?.requestSubmit()
  }
</script>

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Productos</h2>
      <p class="subtitulo-pagina mt-2">
        Catálogo de productos, presentaciones y componentes asociados.
      </p>
    </div>
    {#if data.puedeModificar}
      <button type="button" onclick={abrirCrear} class="boton boton-primario">
        <Plus size={16} strokeWidth={2} />
        Nuevo producto
      </button>
    {/if}
  </section>

  <section class="tarjeta p-5">
    <div class="mb-3">
      <h3 class="seccion-titulo">Búsqueda rápida</h3>
      <p class="mt-0.5 text-sm text-muted-foreground">Encuentra un producto por nombre o código.</p>
    </div>
    <form method="GET">
      <BuscadorProductos
        bind:valor={terminoBusquedaPos}
        resultados={data.resultadosBusqueda}
      />
    </form>
  </section>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron productos."
      enlacePagina={enlacePagina}
      columnasEsqueleto={7}
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar producto…" etiqueta="Buscar producto" />
        </div>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="filtroRequiereReceta"
            value="1"
            checked={data.filtroRequiereReceta === true}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Requiere receta
        </label>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="filtroControlEspecial"
            value="1"
            checked={data.filtroControlEspecial === true}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Control especial
        </label>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="filtroEsServicio"
            value="1"
            checked={data.filtroEsServicio === true}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Servicio
        </label>
        <select
          name="categoriaId"
          aria-label="Filtrar por categoría"
          value={data.categoriaId ?? ''}
          onchange={enviarAlCambiar}
          class="campo w-auto"
        >
          <option value="">Todas las categorías</option>
          {#each data.categorias as categoria (categoria.id)}
            <option value={categoria.id}>{formatearTextoVisible(categoria.nombre)}</option>
          {/each}
        </select>
        <select
          name="laboratorioId"
          aria-label="Filtrar por laboratorio"
          value={data.laboratorioId ?? ''}
          onchange={enviarAlCambiar}
          class="campo w-auto"
        >
          <option value="">Todos los laboratorios</option>
          {#each data.laboratorios as laboratorio (laboratorio.id)}
            <option value={laboratorio.id}>{formatearTextoVisible(laboratorio.nombre)}</option>
          {/each}
        </select>
        <select
          name="orden"
          aria-label="Ordenar por nombre"
          value={data.orden}
          onchange={enviarAlCambiar}
          class="campo w-auto"
        >
          <option value="asc">Nombre A–Z</option>
          <option value="desc">Nombre Z–A</option>
        </select>
      {/snippet}

      {#snippet encabezado()}
        <th>Nombre</th>
        <th>Código</th>
        <th>Categoría</th>
        <th>Laboratorio</th>
        <th>Presentaciones</th>
        <th>Receta</th>
        <th>Control</th>
        <th>Servicio</th>
        <th>Estado</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(producto)}
        <td class="font-medium text-foreground">{formatearTextoVisible(producto.nombre)}</td>
        <td class="font-mono text-xs text-muted-foreground">{producto.codigo ?? '—'}</td>
        <td class="text-muted-foreground">{buscarCategoria(producto.categoriaId)}</td>
        <td class="text-muted-foreground">{buscarLaboratorio(producto.laboratorioId)}</td>
        <td class="text-muted-foreground tabular-nums">{producto.totalPresentaciones}</td>
        <td>
          {#if producto.requiereReceta}
            <span class="badge-base badge-aviso">Sí</span>
          {:else}
            <span class="text-muted-foreground">No</span>
          {/if}
        </td>
        <td>
          {#if producto.controlEspecial}
            <span class="badge-base badge-neutro">Sí</span>
          {:else}
            <span class="text-muted-foreground">No</span>
          {/if}
        </td>
        <td class="text-muted-foreground">{producto.esServicio ? 'Sí' : 'No'}</td>
        <td><BadgeEstado activo={producto.activo} /></td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end gap-1.5">
              <button
                type="button"
                onclick={() => abrirEditar(producto)}
                class="boton boton-secundario boton-sm"
              >
                <Pencil size={14} strokeWidth={1.9} />
                Editar
              </button>
              <button
                type="button"
                onclick={() => abrirAlternar(producto)}
                class="boton boton-sm {producto.activo
                  ? 'boton-peligro-suave'
                  : 'boton-secundario'}"
              >
                <Power size={14} strokeWidth={1.9} />
                {producto.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          {/if}
        </td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <p class="text-sm font-medium text-foreground">No se encontraron productos.</p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o crea el primer producto.
          </p>
          {#if data.puedeModificar}
            <button type="button" onclick={abrirCrear} class="boton boton-primario boton-sm mt-1">
              <Plus size={15} strokeWidth={2} />
              Nuevo producto
            </button>
          {/if}
        </div>
      {/snippet}
    </DataTable>
  </form>
</div>

<form
  method="POST"
  action="?/crearCompleto"
  use:enhance={() => {
    procesandoCrear = true
    return async ({ update }) => {
      procesandoCrear = false
      await update()
    }
  }}
>
  <FormularioModal
    bind:abrir={modalCrearAbierto}
    ancho="amplio"
    titulo="Nuevo producto completo"
    descripcion="Producto, presentaciones y lotes en un solo paso."
  >
    <ProductoCompletoForm
      errores={erroresCrear}
      error={errorGeneral}
      categorias={data.categorias}
      laboratorios={data.laboratorios}
      tipos={data.tiposPresentacion}
      unidades={data.unidadesMedida}
      componentes={data.componentes}
    />

    {#snippet pie()}
      <button
        type="button"
        disabled={procesandoCrear}
        onclick={() => (modalCrearAbierto = false)}
        class="boton boton-secundario"
      >
        Cancelar
      </button>
      <button type="submit" disabled={procesandoCrear} class="boton boton-primario">
        {procesandoCrear ? 'Guardando…' : 'Guardar producto completo'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form id="form-preparar-edicion" method="POST" action="?/prepararEdicion" use:enhance>
  <input type="hidden" name="id" value={idEditar} />
</form>

<form
  method="POST"
  action="?/actualizarCompleto"
  use:enhance={() => {
    procesandoEditar = true
    return async ({ update }) => {
      procesandoEditar = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={edicionCargada?.producto.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    ancho="amplio"
    titulo="Editar producto"
    descripcion="Producto, presentaciones, lotes y componentes en un solo paso."
  >
    {#if edicionCargada}
      <ProductoCompletoForm
        modo="editar"
        errores={erroresEditar}
        error={errorGeneral}
        categorias={data.categorias}
        laboratorios={data.laboratorios}
        tipos={data.tiposPresentacion}
        unidades={data.unidadesMedida}
        componentes={data.componentes}
        productoInicial={edicionCargada.producto}
        presentacionesIniciales={mapearPresentacionesEstado(
          edicionCargada.presentaciones,
          edicionCargada.inventarios,
        )}
        componentesIniciales={edicionCargada.componentes}
      />
    {/if}

    {#snippet pie()}
      <button
        type="button"
        disabled={procesandoEditar}
        onclick={() => (modalEditarAbierto = false)}
        class="boton boton-secundario"
      >
        Cancelar
      </button>
      <button type="submit" disabled={procesandoEditar} class="boton boton-primario">
        {procesandoEditar ? 'Guardando…' : 'Guardar cambios'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form
  method="POST"
  action="?/alternarActivo"
  use:enhance={() => {
    procesandoAlternar = true
    return async ({ update }) => {
      procesandoAlternar = false
      modalConfirmarAbierto = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={productoAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={productoAlternar ? String(!productoAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={productoAlternar?.activo ? 'Desactivar producto' : 'Activar producto'}
    mensaje={`¿Seguro que quieres ${productoAlternar?.activo ? 'desactivar' : 'activar'} “${productoAlternar?.nombre ?? ''}”? El registro no se eliminará.`}
    textoConfirmar={productoAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={productoAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>
