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

  type UnidadMedida = (typeof data.filas)[number]

  const OPCIONES_TIPO = [
    { valor: 'UNIDAD', etiqueta: 'Unidad' },
    { valor: 'PESO', etiqueta: 'Peso' },
    { valor: 'VOLUMEN', etiqueta: 'Volumen' },
  ]

  const ETIQUETAS_TIPO: Record<string, string> = {
    UNIDAD: 'Unidad',
    PESO: 'Peso',
    VOLUMEN: 'Volumen',
  }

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
  let unidadEditando = $state<UnidadMedida | null>(null)
  let unidadAlternar = $state<UnidadMedida | null>(null)
  let nombreCrear = $state('')
  let abreviaturaCrear = $state('')
  let tipoCrear = $state('UNIDAD')
  let nombreEditar = $state('')
  let abreviaturaEditar = $state('')
  let tipoEditar = $state('UNIDAD')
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
      abreviaturaCrear = form.abreviatura ?? ''
      tipoCrear = form.tipo ?? 'UNIDAD'
    }
  })

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true
      nombreEditar = formatearTextoVisible(form.nombre) ?? ''
      abreviaturaEditar = form.abreviatura ?? ''
      tipoEditar = form.tipo ?? 'UNIDAD'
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
      unidadEditando = null
      unidadAlternar = null
      nombreCrear = ''
      abreviaturaCrear = ''
      tipoCrear = 'UNIDAD'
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
    abreviaturaCrear = ''
    tipoCrear = 'UNIDAD'
    modalCrearAbierto = true
  }

  function abrirEditar(unidad: UnidadMedida): void {
    unidadEditando = unidad
    nombreEditar = formatearTextoVisible(unidad.nombre)
    abreviaturaEditar = unidad.abreviatura
    tipoEditar = unidad.tipo
    modalEditarAbierto = true
  }

  function abrirAlternar(unidad: UnidadMedida): void {
    unidadAlternar = unidad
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
      <h2 class="text-lg font-semibold text-foreground">Unidades de medida</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Unidades, pesos y volúmenes usados en las presentaciones.
      </p>
    </div>
    <button
      type="button"
      onclick={abrirCrear}
      class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
    >
      <Plus size={16} strokeWidth={1.8} />
      Nueva unidad
    </button>
  </div>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.total}
      pagina={data.pagina}
      totalPaginas={data.totalPaginas}
      etiquetaVacio="No se encontraron unidades de medida."
      enlacePagina={enlacePagina}
    >
      {#snippet barra()}
        <span class="whitespace-nowrap text-sm text-muted-foreground">{data.total} registros activos</span>
        <div class="w-full sm:w-80">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar unidad..." etiqueta="Buscar" />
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
        <th>Unidad</th>
        <th>Abreviatura</th>
        <th>Tipo</th>
        <th>Estado</th>
        <th>Actualizada</th>
        <th class="text-right">Acciones</th>
      {/snippet}

      {#snippet fila(unidad)}
        <td class="font-medium">{formatearTextoVisible(unidad.nombre)}</td>
        <td>{unidad.abreviatura}</td>
        <td>
          <span
            class="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
          >
            {ETIQUETAS_TIPO[unidad.tipo] ?? unidad.tipo}
          </span>
        </td>
        <td><BadgeEstado activo={unidad.activo} /></td>
        <td class="whitespace-nowrap text-muted-foreground">
          {formatearFecha(unidad.updatedAt)}
        </td>
        <td>
          {#if data.puedeModificar}
          <div class="flex justify-end gap-2">
            <button
              type="button"
              onclick={() => abrirEditar(unidad)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
            >
              <Pencil size={14} strokeWidth={1.8} />
              Editar
            </button>
            <button
              type="button"
              onclick={() => abrirAlternar(unidad)}
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition {unidad.activo
                ? 'border-destructive/40 text-destructive hover:bg-destructive/10'
                : 'hover:bg-accent'}"
            >
              <Power size={14} strokeWidth={1.8} />
              {unidad.activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
          {/if}
        </td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <p class="text-sm font-medium text-foreground">
            No se encontraron unidades de medida.
          </p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o crea la primera unidad de medida.
          </p>
          <button
            type="button"
            onclick={abrirCrear}
            class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 {data.puedeModificar ? '' : 'hidden'}"
          >
            <Plus size={16} strokeWidth={1.8} />
            Nueva unidad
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
    titulo="Nueva unidad de medida"
    descripcion="Completa los datos de la unidad de medida."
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
        placeholder="Ej. Miligramo"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresCrear?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Abreviatura"
        nombre="abreviatura"
        bind:valor={abreviaturaCrear}
        requerido
        maxlength={20}
        placeholder="Ej. mg"
        ayuda="Máximo 20 caracteres."
        error={erroresCrear?.abreviatura ?? ''}
      />
      <div class="space-y-1.5">
        <label class="text-sm font-medium" for="tipo-crear">
          Tipo<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <select
          id="tipo-crear"
          name="tipo"
          required
          value={tipoCrear}
          aria-invalid={erroresCrear?.tipo ? true : undefined}
          aria-describedby={erroresCrear?.tipo ? 'tipo-crear-error' : undefined}
          onchange={(evento) => (tipoCrear = evento.currentTarget.value)}
          class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          {#each OPCIONES_TIPO as opcion (opcion.valor)}
            <option value={opcion.valor}>{opcion.etiqueta} ({opcion.valor})</option>
          {/each}
        </select>
        {#if erroresCrear?.tipo}
          <p id="tipo-crear-error" class="text-xs font-medium text-destructive" role="alert">
            {erroresCrear.tipo}
          </p>
        {/if}
      </div>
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
  <input type="hidden" name="id" value={unidadEditando?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar unidad de medida"
    descripcion="Actualiza los datos de la unidad de medida."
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
        placeholder="Ej. Miligramo"
        ayuda="Entre 2 y 100 caracteres."
        error={erroresEditar?.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Abreviatura"
        nombre="abreviatura"
        bind:valor={abreviaturaEditar}
        requerido
        maxlength={20}
        placeholder="Ej. mg"
        ayuda="Máximo 20 caracteres."
        error={erroresEditar?.abreviatura ?? ''}
      />
      <div class="space-y-1.5">
        <label class="text-sm font-medium" for="tipo-editar">
          Tipo<span class="text-destructive" aria-hidden="true"> *</span>
        </label>
        <select
          id="tipo-editar"
          name="tipo"
          required
          value={tipoEditar}
          aria-invalid={erroresEditar?.tipo ? true : undefined}
          aria-describedby={erroresEditar?.tipo ? 'tipo-editar-error' : undefined}
          onchange={(evento) => (tipoEditar = evento.currentTarget.value)}
          class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
        >
          {#each OPCIONES_TIPO as opcion (opcion.valor)}
            <option value={opcion.valor}>{opcion.etiqueta} ({opcion.valor})</option>
          {/each}
        </select>
        {#if erroresEditar?.tipo}
          <p id="tipo-editar-error" class="text-xs font-medium text-destructive" role="alert">
            {erroresEditar.tipo}
          </p>
        {/if}
      </div>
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
  <input type="hidden" name="id" value={unidadAlternar?.id ?? ''} />
  <input
    type="hidden"
    name="activo"
    value={unidadAlternar ? String(!unidadAlternar.activo) : ''}
  />
  <ConfirmarModal
    bind:abrir={modalConfirmarAbierto}
    titulo={unidadAlternar?.activo
      ? 'Desactivar unidad de medida'
      : 'Activar unidad de medida'}
    mensaje={`¿Seguro que quieres ${unidadAlternar?.activo ? 'desactivar' : 'activar'} “${unidadAlternar?.nombre ?? ''}”? El registro no se eliminará.`}
    textoConfirmar={unidadAlternar?.activo ? 'Desactivar' : 'Activar'}
    peligroso={unidadAlternar?.activo ?? false}
    confirmando={procesandoAlternar}
    tipoBotonConfirmar="submit"
  />
</form>
