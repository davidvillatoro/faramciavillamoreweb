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

  type Laboratorio = (typeof data.filas)[number]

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
  let laboratorioEditando = $state<Laboratorio | null>(null)
  let laboratorioAlternar = $state<Laboratorio | null>(null)
  let nombreCrear = $state('')
  let paisCrear = $state('')
  let contactoCrear = $state('')
  let telefonoCrear = $state('')
  let emailCrear = $state('')
  let nombreEditar = $state('')
  let paisEditar = $state('')
  let contactoEditar = $state('')
  let telefonoEditar = $state('')
  let emailEditar = $state('')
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
      paisCrear = form.pais ?? ''
      contactoCrear = form.contacto ?? ''
      telefonoCrear = form.telefono ?? ''
      emailCrear = form.email ?? ''
    }
  })

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true
      nombreEditar = formatearTextoVisible(form.nombre) ?? ''
      paisEditar = form.pais ?? ''
      contactoEditar = form.contacto ?? ''
      telefonoEditar = form.telefono ?? ''
      emailEditar = form.email ?? ''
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
      laboratorioEditando = null
      laboratorioAlternar = null
      nombreCrear = ''
      paisCrear = ''
      contactoCrear = ''
      telefonoCrear = ''
      emailCrear = ''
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
    paisCrear = ''
    contactoCrear = ''
    telefonoCrear = ''
    emailCrear = ''
    modalCrearAbierto = true
  }

  function abrirEditar(laboratorio: Laboratorio): void {
    laboratorioEditando = laboratorio
    nombreEditar = formatearTextoVisible(laboratorio.nombre)
    paisEditar = formatearTextoVisible(laboratorio.pais)
    contactoEditar = formatearTextoVisible(laboratorio.contacto)
    telefonoEditar = laboratorio.telefono ?? ''
    emailEditar = laboratorio.email ?? ''
    modalEditarAbierto = true
  }

  function abrirAlternar(laboratorio: Laboratorio): void {
    laboratorioAlternar = laboratorio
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
      <h2 class="text-lg font-semibold text-foreground">Laboratorios</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Proveedores y fabricantes de los productos.
      </p>
    </div>
    <button
      type="button"
      onclick={abrirCrear}
      class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
    >
      <Plus size={16} strokeWidth={1.8} />
      Nuevo laboratorio
    </button>
  </div>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron laboratorios."
      enlacePagina={enlacePagina}
    >
      {#snippet barra()}
        <span class="whitespace-nowrap text-sm text-muted-foreground">{data.total} registros activos</span>
        <div class="w-full sm:w-80">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar laboratorio..." etiqueta="Buscar" />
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
        <th>Laboratorio</th>
        <th>País</th>
        <th>Contacto</th>
        <th>Teléfono</th>
        <th>Correo</th>
        <th>Estado</th>
        <th>Actualizada</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(laboratorio)}
        <td class="font-medium">{formatearTextoVisible(laboratorio.nombre)}</td>
        <td class="text-muted-foreground">{laboratorio.pais ?? '—'}</td>
        <td class="text-muted-foreground">{laboratorio.contacto ?? '—'}</td>
        <td class="text-muted-foreground">{laboratorio.telefono ?? '—'}</td>
        <td class="text-muted-foreground">{laboratorio.email ?? '—'}</td>
        <td><BadgeEstado activo={laboratorio.activo} /></td>
        <td class="whitespace-nowrap text-muted-foreground">
          {formatearFecha(laboratorio.updatedAt)}
        </td>
        <td>
          {#if data.puedeModificar}
          <div class="flex justify-end gap-2">
            <button
              type="button"
              onclick={() => abrirEditar(laboratorio)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
            >
              <Pencil size={14} strokeWidth={1.8} />
              Editar
            </button>
            <button
              type="button"
              onclick={() => abrirAlternar(laboratorio)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {laboratorio.activo
                ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                : 'hover:bg-accent'}"
            >
              <Power size={14} strokeWidth={1.8} />
              {laboratorio.activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
          {/if}
        </td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <p class="text-sm font-medium text-foreground">
            No se encontraron laboratorios.
          </p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o crea el primer laboratorio.
          </p>
          <button
            type="button"
            onclick={abrirCrear}
            class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
          >
            <Plus size={16} strokeWidth={1.8} />
            Nuevo laboratorio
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
    titulo="Nuevo laboratorio"
    descripcion="Completa los datos del laboratorio."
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
        placeholder="Ej. Laboratorios VillaMore"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresCrear?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="País"
        nombre="pais"
        bind:valor={paisCrear}
        placeholder="Ej. Paraguay"
      />
      <CampoTexto
        etiqueta="Contacto"
        nombre="contacto"
        bind:valor={contactoCrear}
        placeholder="Persona o área de contacto"
      />
      <CampoTexto
        etiqueta="Teléfono"
        nombre="telefono"
        tipo="tel"
        bind:valor={telefonoCrear}
        maxlength={30}
        placeholder="Ej. 021 123 456"
        ayuda="Máximo 30 caracteres."
        error={erroresCrear?.telefono ?? ''}
      />
      <CampoTexto
        etiqueta="Correo electrónico"
        nombre="email"
        tipo="email"
        bind:valor={emailCrear}
        placeholder="Ej. contacto@laboratorio.com"
        error={erroresCrear?.email ?? ''}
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
  <input type="hidden" name="id" value={laboratorioEditando?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar laboratorio"
    descripcion="Actualiza los datos del laboratorio."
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
        placeholder="Ej. Laboratorios VillaMore"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresEditar?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="País"
        nombre="pais"
        bind:valor={paisEditar}
        placeholder="Ej. Paraguay"
      />
      <CampoTexto
        etiqueta="Contacto"
        nombre="contacto"
        bind:valor={contactoEditar}
        placeholder="Persona o área de contacto"
      />
      <CampoTexto
        etiqueta="Teléfono"
        nombre="telefono"
        tipo="tel"
        bind:valor={telefonoEditar}
        maxlength={30}
        placeholder="Ej. 021 123 456"
        ayuda="Máximo 30 caracteres."
        error={erroresEditar?.telefono ?? ''}
      />
      <CampoTexto
        etiqueta="Correo electrónico"
        nombre="email"
        tipo="email"
        bind:valor={emailEditar}
        placeholder="Ej. contacto@laboratorio.com"
        error={erroresEditar?.email ?? ''}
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
  <input type="hidden" name="id" value={laboratorioAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={laboratorioAlternar ? String(!laboratorioAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={laboratorioAlternar?.activo ? 'Desactivar laboratorio' : 'Activar laboratorio'}
    mensaje={`¿Seguro que quieres ${laboratorioAlternar?.activo ? 'desactivar' : 'activar'} “${laboratorioAlternar?.nombre ?? ''}”? El registro no se eliminará.`}
    textoConfirmar={laboratorioAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={laboratorioAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>
