<script lang="ts">
  import { enhance } from '$app/forms'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Trash2 from 'lucide-svelte/icons/trash-2'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte'
  import FormularioModal from '#lib/components/FormularioModal.svelte'
  import TablaSolicitudes from '#lib/components/solicitudes/TablaSolicitudes.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type Solicitud = {
    id: string
    nombre: string
    cantidadClientes: number
    estado: 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO'
    createdAt: Date | string
    updatedAt: Date | string
  }

  let terminoBusqueda = $state('')
  let modalRegistrarAbierto = $state(false)
  let modalEditarAbierto = $state(false)
  let modalEliminarAbierto = $state(false)
  let nombreRegistrar = $state('')
  let nombreEditar = $state('')
  let solicitudEditando = $state<Solicitud | null>(null)
  let solicitudEliminar = $state<Solicitud | null>(null)
  let procesandoRegistrar = $state(false)
  let procesandoEditar = $state(false)
  let procesandoEliminar = $state(false)
  let formularioAvisado: unknown = null

  let errorGeneral = $derived(form && 'error' in form ? form.error : undefined)
  let erroresRegistrar = $derived(
    form && 'registrarAbierto' in form && 'errores' in form ? form.errores : undefined,
  )
  let erroresEditar = $derived(
    form && 'editarAbierto' in form && 'erroresEditar' in form ? form.erroresEditar : undefined,
  )

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  $effect(() => {
    if (form && 'registrarAbierto' in form && form.registrarAbierto) {
      modalRegistrarAbierto = true
      nombreRegistrar = form.nombre ?? ''
    }
  })

  $effect(() => {
    if (form && 'editarAbierto' in form && form.editarAbierto) {
      modalEditarAbierto = true
      nombreEditar = form.nombreEditar ?? ''
      if (form.id && !solicitudEditando) {
        const encontrada = data.solicitudes.find((s) => s.id === form.id)
        if (encontrada) solicitudEditando = encontrada
      }
    }
  })

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form
        mostrarToast(form.exito)
      }
      modalRegistrarAbierto = false
      modalEditarAbierto = false
      modalEliminarAbierto = false
      nombreRegistrar = ''
      nombreEditar = ''
      solicitudEditando = null
      solicitudEliminar = null
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error && !modalRegistrarAbierto && !modalEditarAbierto && !modalEliminarAbierto) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  function abrirRegistrar(): void {
    nombreRegistrar = ''
    modalRegistrarAbierto = true
  }

  function abrirEditar(solicitud: Solicitud): void {
    solicitudEditando = solicitud
    nombreEditar = formatearTextoVisible(solicitud.nombre)
    modalEditarAbierto = true
  }

  function abrirEliminar(solicitud: Solicitud): void {
    solicitudEliminar = solicitud
    modalEliminarAbierto = true
  }

  function enviarAlCambiar(evento: Event): void {
    const formulario = (evento.currentTarget as HTMLInputElement | HTMLSelectElement).form
    formulario?.requestSubmit()
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">Productos solicitados</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Registro de productos que los clientes pidieron y no están en el catálogo.
      </p>
    </div>
    <button
      type="button"
      onclick={abrirRegistrar}
      class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
    >
      <Plus size={16} strokeWidth={1.8} />
      Registrar solicitud
    </button>
  </div>

  <form method="GET" class="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
    <div class="w-full sm:w-72">
      <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar producto solicitado..." etiqueta="Buscar solicitud" />
    </div>
    <label class="flex flex-col gap-1 text-sm text-muted-foreground">
      <span>Estado</span>
      <select
        name="estado"
        aria-label="Filtrar por estado"
        value={data.estado}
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

  <TablaSolicitudes filas={data.solicitudes}>
    {#snippet acciones(solicitud)}
      {#if data.puedeModificarSolicitudes}
        <form method="POST" action="?/cambiarEstado" use:enhance class="inline-flex">
          <input type="hidden" name="id" value={solicitud.id} />
          <select
            name="estado"
            aria-label={`Cambiar estado de ${solicitud.nombre}`}
            value={solicitud.estado}
            onchange={enviarAlCambiar}
            class="rounded-lg border bg-background px-2 py-1.5 text-xs outline-none ring-ring transition focus-visible:ring-2"
          >
            <option value="PENDIENTE">Pendiente</option>
            <option value="ATENDIDO">Atendido</option>
            <option value="DESCARTADO">Descartado</option>
          </select>
        </form>
        <button
          type="button"
          onclick={() => abrirEditar(solicitud)}
          class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
        >
          <Pencil size={14} strokeWidth={1.8} />
          Editar
        </button>
        <button
          type="button"
          onclick={() => abrirEliminar(solicitud)}
          class="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/10"
        >
          <Trash2 size={14} strokeWidth={1.8} />
          Eliminar
        </button>
      {/if}
    {/snippet}
  </TablaSolicitudes>
</div>

<form
  method="POST"
  action="?/registrar"
  use:enhance={() => {
    procesandoRegistrar = true
    return async ({ update }) => {
      procesandoRegistrar = false
      await update()
    }
  }}
>
  <FormularioModal
    bind:abrir={modalRegistrarAbierto}
    titulo="Registrar producto solicitado"
    descripcion="Si el producto ya fue solicitado antes, se sumará un cliente al contador."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalRegistrarAbierto}
        <p class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {errorGeneral}
        </p>
      {/if}
      <CampoTexto
        etiqueta="Nombre del producto"
        nombre="nombre"
        bind:valor={nombreRegistrar}
        requerido
        maxlength={150}
        placeholder="Ej. Ibuprofeno 400 mg"
        ayuda="Entre 2 y 150 caracteres. Se guarda normalizado para evitar duplicados."
        error={erroresRegistrar?.nombre ?? ''}
      />
    </div>

    {#snippet pie()}
      <button type="button" disabled={procesandoRegistrar} onclick={() => (modalRegistrarAbierto = false)} class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60">
        Cancelar
      </button>
      <button type="submit" disabled={procesandoRegistrar} class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {procesandoRegistrar ? 'Guardando...' : 'Registrar'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form
  method="POST"
  action="?/editarNombre"
  use:enhance={() => {
    procesandoEditar = true
    return async ({ update }) => {
      procesandoEditar = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={solicitudEditando?.id ?? form?.id ?? ''} />
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar solicitud"
    descripcion="Corrige el nombre del producto solicitado."
  >
    <div class="space-y-4">
      {#if errorGeneral && modalEditarAbierto}
        <p class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {errorGeneral}
        </p>
      {/if}
      <CampoTexto
        etiqueta="Nombre del producto"
        nombre="nombre"
        bind:valor={nombreEditar}
        requerido
        maxlength={150}
        placeholder="Ej. Ibuprofeno 400 mg"
        ayuda="Si el nombre ya existe en otra solicitud, se rechazará el cambio."
        error={erroresEditar?.nombre ?? ''}
      />
    </div>

    {#snippet pie()}
      <button type="button" disabled={procesandoEditar} onclick={() => (modalEditarAbierto = false)} class="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60">
        Cancelar
      </button>
      <button type="submit" disabled={procesandoEditar} class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
        {procesandoEditar ? 'Guardando...' : 'Guardar cambios'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

<form
  method="POST"
  action="?/eliminar"
  use:enhance={() => {
    procesandoEliminar = true
    return async ({ update }) => {
      procesandoEliminar = false
      modalEliminarAbierto = false
      await update()
    }
  }}
>
  <input type="hidden" name="id" value={solicitudEliminar?.id ?? ''} />
  <ConfirmarModal
    bind:abrir={modalEliminarAbierto}
    titulo="Eliminar solicitud"
    mensaje={`¿Seguro que quieres eliminar la solicitud "${formatearTextoVisible(solicitudEliminar?.nombre ?? '')}"? Esta acción no se puede deshacer.`}
    textoConfirmar="Eliminar"
    peligroso={true}
    confirmando={procesandoEliminar}
    tipoBotonConfirmar="submit"
  />
</form>
