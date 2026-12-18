<script lang="ts">
  import { enhance } from '$app/forms'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type Cliente = (typeof data.filas)[number]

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
  let clienteEditando = $state<Cliente | null>(null)
  let clienteAlternar = $state<Cliente | null>(null)
  let nombreCrear = $state('')
  let cedulaCrear = $state('')
  let telefonoCrear = $state('')
  let emailCrear = $state('')
  let direccionCrear = $state('')
  let nombreEditar = $state('')
  let cedulaEditar = $state('')
  let telefonoEditar = $state('')
  let emailEditar = $state('')
  let direccionEditar = $state('')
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
      cedulaCrear = form.cedula ?? ''
      telefonoCrear = form.telefono ?? ''
      emailCrear = form.email ?? ''
      direccionCrear = form.direccion ?? ''
    }
  })

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true
      nombreEditar = form.nombre ?? ''
      cedulaEditar = form.cedula ?? ''
      telefonoEditar = form.telefono ?? ''
      emailEditar = form.email ?? ''
      direccionEditar = form.direccion ?? ''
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
      clienteEditando = null
      clienteAlternar = null
      nombreCrear = ''
      cedulaCrear = ''
      telefonoCrear = ''
      emailCrear = ''
      direccionCrear = ''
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
    cedulaCrear = ''
    telefonoCrear = ''
    emailCrear = ''
    direccionCrear = ''
    modalCrearAbierto = true
  }

  function abrirEditar(cliente: Cliente): void {
    clienteEditando = cliente
    nombreEditar = formatearTextoVisible(cliente.nombre)
    cedulaEditar = cliente.cedula ?? ''
    telefonoEditar = cliente.telefono ?? ''
    emailEditar = cliente.email ?? ''
    direccionEditar = formatearTextoVisible(cliente.direccion)
    modalEditarAbierto = true
  }

  function abrirAlternar(cliente: Cliente): void {
    clienteAlternar = cliente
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
      <h2 class="titulo-pagina">Clientes</h2>
      <p class="subtitulo-pagina mt-2">Directorio de clientes registrados en la farmacia.</p>
    </div>
    {#if data.puedeModificar}
      <button type="button" onclick={abrirCrear} class="boton boton-primario">
        <Plus size={16} strokeWidth={2} />
        Nuevo cliente
      </button>
    {/if}
  </section>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron clientes."
      enlacePagina={enlacePagina}
      columnasEsqueleto={6}
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar cliente…" etiqueta="Buscar cliente" />
        </div>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="mostrarInactivos"
            value="1"
            checked={data.mostrarInactivos}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Mostrar inactivos
        </label>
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
        <th>Cliente</th>
        <th>Cédula</th>
        <th>Teléfono</th>
        <th>Correo</th>
        <th>Dirección</th>
        <th>Estado</th>
        <th>Actualizado</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(cliente)}
        <td class="font-medium text-foreground">{formatearTextoVisible(cliente.nombre)}</td>
        <td class="text-muted-foreground tabular-nums">{cliente.cedula ?? '—'}</td>
        <td class="text-muted-foreground tabular-nums">{cliente.telefono ?? '—'}</td>
        <td class="text-muted-foreground">{cliente.email ?? '—'}</td>
        <td class="max-w-xs truncate text-muted-foreground">{cliente.direccion ?? '—'}</td>
        <td><BadgeEstado activo={cliente.activo} /></td>
        <td class="text-xs whitespace-nowrap text-muted-foreground">
          {formatearFecha(cliente.updatedAt)}
        </td>
        <td>
          {#if data.puedeModificar}
            <div class="flex justify-end gap-1.5">
              <button
                type="button"
                onclick={() => abrirEditar(cliente)}
                class="boton boton-secundario boton-sm"
              >
                <Pencil size={14} strokeWidth={1.9} />
                Editar
              </button>
              <button
                type="button"
                onclick={() => abrirAlternar(cliente)}
                class="boton boton-sm {cliente.activo
                  ? 'boton-peligro-suave'
                  : 'boton-secundario'}"
              >
                <Power size={14} strokeWidth={1.9} />
                {cliente.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          {/if}
        </td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <p class="text-sm font-medium text-foreground">No se encontraron clientes.</p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o crea el primer cliente.
          </p>
          {#if data.puedeModificar}
            <button type="button" onclick={abrirCrear} class="boton boton-primario boton-sm mt-1">
              <Plus size={15} strokeWidth={2} />
              Nuevo cliente
            </button>
          {/if}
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
    titulo="Nuevo cliente"
    descripcion="Completa los datos del cliente."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalCrearAbierto}
        <p
          class="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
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
        placeholder="Ej. María González"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresCrear?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Cédula"
        nombre="cedula"
        bind:valor={cedulaCrear}
        maxlength={30}
        placeholder="Ej. 1234567"
        ayuda="Máximo 30 caracteres."
        error={erroresCrear?.cedula ?? ''}
      />
      <CampoTexto
        etiqueta="Teléfono"
        nombre="telefono"
        tipo="tel"
        bind:valor={telefonoCrear}
        maxlength={30}
        placeholder="Ej. 0981 123 456"
        ayuda="Máximo 30 caracteres."
        error={erroresCrear?.telefono ?? ''}
      />
      <CampoTexto
        etiqueta="Correo electrónico"
        nombre="email"
        tipo="email"
        bind:valor={emailCrear}
        placeholder="Ej. maria@correo.com"
        error={erroresCrear?.email ?? ''}
      />
      <CampoTexto
        etiqueta="Dirección"
        nombre="direccion"
        tipo="textarea"
        filas={2}
        bind:valor={direccionCrear}
        placeholder="Dirección del cliente"
      />
    </div>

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
  <input type="hidden" name="id" value={clienteEditando?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar cliente"
    descripcion="Actualiza los datos del cliente."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalEditarAbierto}
        <p
          class="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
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
        placeholder="Ej. María González"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresEditar?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Cédula"
        nombre="cedula"
        bind:valor={cedulaEditar}
        maxlength={30}
        placeholder="Ej. 1234567"
        ayuda="Máximo 30 caracteres."
        error={erroresEditar?.cedula ?? ''}
      />
      <CampoTexto
        etiqueta="Teléfono"
        nombre="telefono"
        tipo="tel"
        bind:valor={telefonoEditar}
        maxlength={30}
        placeholder="Ej. 0981 123 456"
        ayuda="Máximo 30 caracteres."
        error={erroresEditar?.telefono ?? ''}
      />
      <CampoTexto
        etiqueta="Correo electrónico"
        nombre="email"
        tipo="email"
        bind:valor={emailEditar}
        placeholder="Ej. maria@correo.com"
        error={erroresEditar?.email ?? ''}
      />
      <CampoTexto
        etiqueta="Dirección"
        nombre="direccion"
        tipo="textarea"
        filas={2}
        bind:valor={direccionEditar}
        placeholder="Dirección del cliente"
      />
    </div>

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
  <input type="hidden" name="id" value={clienteAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={clienteAlternar ? String(!clienteAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={clienteAlternar?.activo ? 'Desactivar cliente' : 'Activar cliente'}
    mensaje={`¿Seguro que quieres ${clienteAlternar?.activo ? 'desactivar' : 'activar'} “${clienteAlternar?.nombre ?? ''}”? El registro no se eliminará.`}
    textoConfirmar={clienteAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={clienteAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>
