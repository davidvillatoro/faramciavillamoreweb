<script lang="ts">
  import { enhance } from '$app/forms'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import Buscador from '#lib/components/Buscador.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type Componente = (typeof data.filas)[number]

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  function enlacePagina(pagina: number): string {
    const parametros = new URLSearchParams()

    if (data.busqueda) parametros.set('q', data.busqueda)
    if (data.mostrarInactivos) parametros.set('mostrarInactivos', '1')
    if (data.orden === 'desc') parametros.set('orden', 'desc')
    parametros.set('pagina', String(pagina))

    return `?${parametros.toString()}`
  }

  let terminoBusqueda = $state('')
  let modalCrearAbierto = $state(false)
  let modalEditarAbierto = $state(false)
  let modalConfirmarAbierto = $state(false)
  let componenteEditando = $state<Componente | null>(null)
  let componenteAlternar = $state<Componente | null>(null)
  let nombreCrear = $state('')
  let descripcionCrear = $state('')
  let nombreEditar = $state('')
  let descripcionEditar = $state('')
  let procesandoCrear = $state(false)
  let procesandoEditar = $state(false)
  let procesandoAlternar = $state(false)
  let formularioAvisado: unknown = null

  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)
  let erroresCrear = $derived(
    form && 'crearAbierto' in form && 'errores' in form ? form.errores : undefined,
  )
  let erroresEditar = $derived(
    form && 'actualizarAbierto' in form && 'errores' in form ? form.errores : undefined,
  )

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  $effect(() => {
    if (form && 'crearAbierto' in form && form.crearAbierto) {
      modalCrearAbierto = true
      nombreCrear = form.nombre ?? ''
      descripcionCrear = form.descripcion ?? ''
    }
  })

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true
      nombreEditar = formatearTextoVisible(form.nombre) ?? ''
      descripcionEditar = form.descripcion ?? ''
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
      componenteEditando = null
      componenteAlternar = null
      nombreCrear = ''
      descripcionCrear = ''
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalCrearAbierto && !modalEditarAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  function abrirCrear(): void {
    nombreCrear = ''
    descripcionCrear = ''
    modalCrearAbierto = true
  }

  function abrirEditar(componente: Componente): void {
    componenteEditando = componente
    nombreEditar = formatearTextoVisible(componente.nombre)
    descripcionEditar = componente.descripcion ?? ''
    modalEditarAbierto = true
  }

  function abrirAlternar(componente: Componente): void {
    componenteAlternar = componente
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
      <h2 class="text-lg font-semibold text-foreground">Componentes</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Componentes activos farmacéuticos.
      </p>
    </div>
    <button
      type="button"
      onclick={abrirCrear}
      class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
    >
      <Plus size={16} strokeWidth={1.8} />
      Nuevo componente
    </button>
  </div>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron componentes."
      enlacePagina={enlacePagina}
    >
      {#snippet barra()}
        <span class="whitespace-nowrap text-sm text-muted-foreground">{data.total} registros activos</span>
        <div class="w-full sm:w-80">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar componente..." etiqueta="Buscar" />
        </div>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="mostrarInactivos"
            value="1"
            checked={data.mostrarInactivos}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-villamore-turquesa"
          />
          Mostrar inactivos
        </label>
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
        <th>Componente</th>
        <th>Descripción</th>
        <th>Estado</th>
        <th>Actualizada</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(componente)}
        <td class="font-medium">{formatearTextoVisible(componente.nombre)}</td>
        <td class="text-muted-foreground">{componente.descripcion ?? '—'}</td>
        <td><BadgeEstado activo={componente.activo} /></td>
        <td class="whitespace-nowrap text-muted-foreground">
          {formatearFecha(componente.updatedAt)}
        </td>
        <td>
          {#if data.puedeModificar}
          <div class="flex justify-end gap-2">
            <button
              type="button"
              onclick={() => abrirEditar(componente)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
            >
              <Pencil size={14} strokeWidth={1.8} />
              Editar
            </button>
            <button
              type="button"
              onclick={() => abrirAlternar(componente)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {componente.activo
                ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                : 'hover:bg-accent'}"
            >
              <Power size={14} strokeWidth={1.8} />
              {componente.activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
          {/if}
        </td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <p class="text-sm font-medium text-foreground">
            No se encontraron componentes.
          </p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o crea el primer componente.
          </p>
          <button
            type="button"
            onclick={abrirCrear}
            class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
          >
            <Plus size={16} strokeWidth={1.8} />
            Nuevo componente
          </button>
        </div>
      {/snippet}
    </DataTable>
  </form>
</div>

<form
  method="POST"
  action="?/crear"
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
    titulo="Nuevo componente"
    descripcion="Completa los datos del componente."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalCrearAbierto}
        <p
          class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errorGeneral}
        </p>
      {/if}
      <CampoTexto
        etiqueta="Nombre"
        nombre="nombre"
        bind:valor={nombreCrear}
        requerido
        maxlength={100}
        placeholder="Ej. Paracetamol"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresCrear?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Descripción"
        nombre="descripcion"
        tipo="textarea"
        bind:valor={descripcionCrear}
        placeholder="Descripción opcional"
      />
    </div>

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
        {procesandoCrear ? 'Guardando…' : 'Guardar'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form
  method="POST"
  action="?/actualizar"
  use:enhance={() => {
    procesandoEditar = true
    return async ({ update }) => {
      procesandoEditar = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={componenteEditando?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar componente"
    descripcion="Actualiza los datos del componente."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalEditarAbierto}
        <p
          class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {errorGeneral}
        </p>
      {/if}
      <CampoTexto
        etiqueta="Nombre"
        nombre="nombre"
        bind:valor={nombreEditar}
        requerido
        maxlength={100}
        placeholder="Ej. Paracetamol"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresEditar?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Descripción"
        nombre="descripcion"
        tipo="textarea"
        bind:valor={descripcionEditar}
        placeholder="Descripción opcional"
      />
    </div>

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
  <input type="hidden" name="id" value={componenteAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={componenteAlternar ? String(!componenteAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={componenteAlternar?.activo ? 'Desactivar componente' : 'Activar componente'}
    mensaje={`¿Seguro que quieres ${componenteAlternar?.activo ? 'desactivar' : 'activar'} “${componenteAlternar?.nombre ?? ''}”? El registro no se eliminará.`}
    textoConfirmar={componenteAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={componenteAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>
