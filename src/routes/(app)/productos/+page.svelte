<script lang="ts">
  import { enhance } from '$app/forms'
  import { tick } from 'svelte'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import Buscador from '#lib/components/Buscador.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import BuscadorProductos from '#lib/components/BuscadorProductos.svelte'
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import ProductoCompletoForm from '#lib/components/ProductoCompletoForm.svelte'
  import TablaSolicitudes from '#lib/components/solicitudes/TablaSolicitudes.svelte'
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
  let terminoBusquedaSolicitud = $state('')
  let modalCrearAbierto = $state(false)
  let modalEditarAbierto = $state(false)
  let modalConfirmarAbierto = $state(false)
  let modalSolicitudAbierto = $state(false)
  let productoAlternar = $state<ProductoFila | null>(null)
  let idEditar = $state('')
  let edicionCargada = $state<EdicionCargada | null>(null)
  let nombreSolicitud = $state('')
  let procesandoCrear = $state(false)
  let procesandoEditar = $state(false)
  let procesandoAlternar = $state(false)
  let procesandoSolicitud = $state(false)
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
  let erroresSolicitud = $derived(
    form && 'registrarSolicitudAbierto' in form && 'erroresSolicitud' in form
      ? form.erroresSolicitud
      : undefined,
  )

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  $effect(() => {
    terminoBusquedaPos = data.busquedaPos
  })

  $effect(() => {
    terminoBusquedaSolicitud = data.busquedaSolicitud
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
    if (form && 'registrarSolicitudAbierto' in form && form.registrarSolicitudAbierto) {
      modalSolicitudAbierto = true
      nombreSolicitud = form.nombreSolicitud ?? ''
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
      modalSolicitudAbierto = false
      productoAlternar = null
      edicionCargada = null
      nombreSolicitud = ''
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

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">Productos</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Productos, presentaciones y componentes asociados.
      </p>
    </div>
    {#if data.puedeModificar && data.pestana === 'productos'}
      <button
        type="button"
        onclick={abrirCrear}
        class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        <Plus size={16} strokeWidth={1.8} />
        Nuevo producto
      </button>
    {:else if data.pestana === 'solicitados'}
      <button
        type="button"
        onclick={() => (modalSolicitudAbierto = true)}
        class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        <Plus size={16} strokeWidth={1.8} />
        Registrar solicitud
      </button>
    {/if}
  </div>

  <div class="flex gap-2 border-b">
    <a
      href="?tab=productos"
      class="border-b-2 px-3 py-2 text-sm font-medium transition {data.pestana === 'productos'
        ? 'border-villamore-azul text-villamore-azul'
        : 'border-transparent text-muted-foreground hover:text-foreground'}"
    >
      Catálogo
    </a>
    <a
      href="?tab=solicitados"
      class="border-b-2 px-3 py-2 text-sm font-medium transition {data.pestana === 'solicitados'
        ? 'border-villamore-azul text-villamore-azul'
        : 'border-transparent text-muted-foreground hover:text-foreground'}"
    >
      Solicitados
    </a>
  </div>

  {#if data.pestana === 'productos'}
  <section class="rounded-xl border bg-card p-5">
    <h3 class="mb-2 text-sm font-semibold">Búsqueda rápida</h3>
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
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar producto�" etiqueta="Buscar producto" />
        </div>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="filtroRequiereReceta"
            value="1"
            checked={data.filtroRequiereReceta === true}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-villamore-turquesa"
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
            class="size-4 rounded border-input accent-villamore-turquesa"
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
            class="size-4 rounded border-input accent-villamore-turquesa"
          />
          Servicio
        </label>
        <select
          name="categoriaId"
          aria-label="Filtrar por categoría"
          value={data.categoriaId ?? ''}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Todas</option>
          {#each data.categorias as categoria (categoria.id)}
            <option value={categoria.id}>{formatearTextoVisible(categoria.nombre)}</option>
          {/each}
        </select>
        <select
          name="laboratorioId"
          aria-label="Filtrar por laboratorio"
          value={data.laboratorioId ?? ''}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          <option value="">Todos</option>
          {#each data.laboratorios as laboratorio (laboratorio.id)}
            <option value={laboratorio.id}>{formatearTextoVisible(laboratorio.nombre)}</option>
          {/each}
        </select>
        <select
          name="orden"
          aria-label="Ordenar por nombre"
          value={data.orden}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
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
        <td class="font-medium">{formatearTextoVisible(producto.nombre)}</td>
        <td class="text-muted-foreground">{producto.codigo ?? '—'}</td>
        <td class="text-muted-foreground">{buscarCategoria(producto.categoriaId)}</td>
        <td class="text-muted-foreground">{buscarLaboratorio(producto.laboratorioId)}</td>
        <td class="text-muted-foreground">{producto.totalPresentaciones}</td>
        <td class="text-muted-foreground">{producto.requiereReceta ? 'Sí' : 'No'}</td>
        <td class="text-muted-foreground">{producto.controlEspecial ? 'Sí' : 'No'}</td>
        <td class="text-muted-foreground">{producto.esServicio ? 'Sí' : 'No'}</td>
        <td><BadgeEstado activo={producto.activo} /></td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onclick={() => abrirEditar(producto)}
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
              >
                <Pencil size={14} strokeWidth={1.8} />
                Editar
              </button>
              <button
                type="button"
                onclick={() => abrirAlternar(producto)}
                class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {producto.activo
                  ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                  : 'hover:bg-accent'}"
              >
                <Power size={14} strokeWidth={1.8} />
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
            <button
              type="button"
              onclick={abrirCrear}
              class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus size={16} strokeWidth={1.8} />
              Nuevo producto
            </button>
          {/if}
        </div>
      {/snippet}
    </DataTable>
  </form>
  {:else}
  <form method="GET" class="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
    <input type="hidden" name="tab" value="solicitados" />
    <div class="w-full sm:w-72">
      <BuscadorEnVivo nombre="qs" valor={terminoBusquedaSolicitud} placeholder="Buscar producto solicitado..." etiqueta="Buscar solicitud" />
    </div>
    <label class="flex flex-col gap-1 text-sm text-muted-foreground">
      <span>Estado</span>
      <select
        name="estadoSolicitud"
        aria-label="Filtrar por estado"
        value={data.estadoSolicitud}
        onchange={enviarAlCambiar}
        class="rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring transition focus-visible:ring-2"
      >
        <option value="">Todos</option>
        <option value="PENDIENTE">Pendiente</option>
        <option value="ATENDIDO">Atendido</option>
        <option value="DESCARTADO">Descartado</option>
      </select>
    </label>
  </form>

  <div class="text-sm text-muted-foreground">
    {data.solicitudes.length} solicitud{data.solicitudes.length === 1 ? '' : 'es'}
  </div>

  <TablaSolicitudes filas={data.solicitudes} />
  {/if}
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
        class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={procesandoCrear}
        class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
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


<form
  method="POST"
  action="?/registrarSolicitud"
  use:enhance={() => {
    procesandoSolicitud = true
    return async ({ update }) => {
      procesandoSolicitud = false
      await update()
    }
  }}
>
  <FormularioModal
    bind:abrir={modalSolicitudAbierto}
    titulo="Registrar producto solicitado"
    descripcion="Si el producto ya fue solicitado antes, se sumará un cliente al contador."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalSolicitudAbierto}
        <p
          class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errorGeneral}
        </p>
      {/if}
      <CampoTexto
        etiqueta="Nombre del producto"
        nombre="nombre"
        bind:valor={nombreSolicitud}
        requerido
        maxlength={150}
        placeholder="Ej. Ibuprofeno 400 mg"
        ayuda="Entre 2 y 150 caracteres. Se guarda normalizado para evitar duplicados."
        error={erroresSolicitud?.nombre ?? ''}
      />
    </div>

    {#snippet pie()}
      <button
        type="button"
        disabled={procesandoSolicitud}
        onclick={() => (modalSolicitudAbierto = false)}
        class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={procesandoSolicitud}
        class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {procesandoSolicitud ? 'Guardando...' : 'Registrar'}
      </button>
    {/snippet}
  </FormularioModal>
</form>
