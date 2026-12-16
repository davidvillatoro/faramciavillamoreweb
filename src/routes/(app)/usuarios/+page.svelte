<script lang="ts">
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import { enhance } from '$app/forms'
  import KeyRound from 'lucide-svelte/icons/key-round'
  import Pencil from 'lucide-svelte/icons/pencil'
  import Plus from 'lucide-svelte/icons/plus'
  import Power from 'lucide-svelte/icons/power'
  import ShieldOff from 'lucide-svelte/icons/shield-off'
  import BadgeEstado from '#lib/components/BadgeEstado.svelte'
  import RoleBadge from '#lib/components/RoleBadge.svelte'
  import PermisosMatrix from '#lib/components/PermisosMatrix.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import { formatearTextoVisible } from '#lib/texto.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  type Usuario = (typeof data.usuarios)[number]

  let terminoBusqueda = $state('')
  let filtroRol = $state('TODOS')
  let filtroActivo = $state('todos')

  let modalCrearAbierto = $state(false)
  let modalEditarAbierto = $state(false)
  let modalResetAbierto = $state(false)
  let modalConfirmarAbierto = $state(false)

  let usuarioEditando = $state<Usuario | null>(null)
  let usuarioReset = $state<Usuario | null>(null)
  let usuarioAlternar = $state<Usuario | null>(null)

  let nombreCrear = $state('')
  let emailCrear = $state('')
  let rolCrear = $state<'ADMIN' | 'CAJERO' | 'FARMACEUTICO'>('CAJERO')
  let activoCrear = $state(true)
  let passwordCrear = $state('')
  let confirmacionCrear = $state('')

  let nombreEditar = $state('')
  let emailEditar = $state('')
  let rolEditar = $state<'ADMIN' | 'CAJERO' | 'FARMACEUTICO'>('CAJERO')
  let activoEditar = $state(true)

  let passwordReset = $state('')
  let confirmacionReset = $state('')

  let procesandoCrear = $state(false)
  let procesandoEditar = $state(false)
  let procesandoReset = $state(false)
  let procesandoAlternar = $state(false)
  let procesandoCerrarSesiones = $state<string | null>(null)
  let formularioAvisado: unknown = null

  let errorGeneral = $derived(form && 'error' in form ? (form.error as string) : undefined)
  let erroresCrear = $derived(form && 'crearAbierto' in form && 'errores' in form ? (form.errores as Record<string, string>) : undefined)
  let erroresEditar = $derived(form && 'actualizarAbierto' in form && 'errores' in form ? (form.errores as Record<string, string>) : undefined)
  let erroresReset = $derived(form && 'resetAbierto' in form && 'errores' in form ? (form.errores as Record<string, string>) : undefined)

  $effect(() => {
    terminoBusqueda = data.busqueda
    filtroRol = data.filtroRol
    filtroActivo = data.filtroActivo
  })

  $effect(() => {
    if (form && 'crearAbierto' in form && form.crearAbierto) {
      modalCrearAbierto = true
      nombreCrear = (form.nombre as string) ?? ''
      emailCrear = (form.email as string) ?? ''
      rolCrear = ((form.rol as any) ?? 'CAJERO')
      activoCrear = (form.activo as boolean) ?? true
      passwordCrear = ''
      confirmacionCrear = ''
    }
  })

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true
      if (!usuarioEditando && form.id) {
        usuarioEditando = data.usuarios.find((u) => u.id === form.id) ?? null
      }
      nombreEditar = (form.nombre as string) ?? usuarioEditando?.nombre ?? ''
      emailEditar = (form.email as string) ?? usuarioEditando?.email ?? ''
      rolEditar = ((form.rol as any) ?? usuarioEditando?.rol ?? 'CAJERO')
      activoEditar = (form.activo as boolean) ?? usuarioEditando?.activo ?? true
    }
  })

  $effect(() => {
    if (form && 'resetAbierto' in form && form.resetAbierto) {
      modalResetAbierto = true
      if (!usuarioReset && form.id) {
        usuarioReset = data.usuarios.find((u) => u.id === form.id) ?? null
      }
      passwordReset = ''
      confirmacionReset = ''
    }
  })

  $effect(() => {
    if (!form || form === formularioAvisado) return
    if ('exito' in form && form.exito) {
      mostrarToast(form.exito as string, 'exito')
      modalCrearAbierto = false
      modalEditarAbierto = false
      modalResetAbierto = false
      modalConfirmarAbierto = false
      usuarioEditando = null
      usuarioReset = null
      usuarioAlternar = null
      passwordCrear = ''
      confirmacionCrear = ''
      passwordReset = ''
      confirmacionReset = ''
    } else if ('error' in form && form.error && !('crearAbierto' in form) && !('actualizarAbierto' in form) && !('resetAbierto' in form)) {
      mostrarToast(form.error as string, 'error')
    }
    formularioAvisado = form
  })

  function enlaceFiltros(): string {
    const params = new URLSearchParams()
    if (terminoBusqueda.trim()) params.set('q', terminoBusqueda.trim())
    if (filtroRol !== 'TODOS') params.set('rol', filtroRol)
    if (filtroActivo !== 'todos') params.set('activo', filtroActivo)
    const qs = params.toString()
    return qs ? `?${qs}` : '/usuarios'
  }

  function aplicarFiltros() {
    window.location.href = enlaceFiltros()
  }

  function abrirCrear() {
    nombreCrear = ''
    emailCrear = ''
    rolCrear = 'CAJERO'
    activoCrear = true
    passwordCrear = ''
    confirmacionCrear = ''
    modalCrearAbierto = true
  }

  function abrirEditar(usuario: Usuario) {
    usuarioEditando = usuario
    nombreEditar = formatearTextoVisible(usuario.nombre)
    emailEditar = usuario.email
    rolEditar = usuario.rol
    activoEditar = usuario.activo
    modalEditarAbierto = true
  }

  function abrirReset(usuario: Usuario) {
    usuarioReset = usuario
    passwordReset = ''
    confirmacionReset = ''
    modalResetAbierto = true
  }

  function abrirAlternar(usuario: Usuario) {
    usuarioAlternar = usuario
    modalConfirmarAbierto = true
  }

  function formatoFecha(fecha: Date | string): string {
    return new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(fecha))
  }
</script>

<svelte:head>
  <title>Usuarios | VillaMore</title>
</svelte:head>

<div class="space-y-6">
  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h1 class="text-2xl font-bold text-slate-900">Usuarios</h1>
      <p class="text-sm text-slate-600">Gestiona cuentas, roles y acceso al sistema.</p>
    </div>
    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
      onclick={abrirCrear}
    >
      <Plus class="h-4 w-4" />
      Nuevo usuario
    </button>
  </div>

  <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div class="grid gap-3 md:grid-cols-[1fr_180px_180px_auto]">
      <div class="block">
        <span class="mb-1 block text-sm font-medium text-slate-700">Buscar</span>
        <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Nombre o correo" etiqueta="Buscar usuario" />
      </div>
      <label class="block">
        <span class="mb-1 block text-sm font-medium text-slate-700">Rol</span>
        <select class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={filtroRol}>
          <option value="TODOS">Todos</option>
          <option value="ADMIN">Administrador</option>
          <option value="FARMACEUTICO">Farmac�utico</option>
          <option value="CAJERO">Cajero</option>
        </select>
      </label>
      <label class="block">
        <span class="mb-1 block text-sm font-medium text-slate-700">Estado</span>
        <select class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={filtroActivo}>
          <option value="todos">Todos</option>
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
        </select>
      </label>
      <div class="flex items-end">
        <button type="button" class="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50" onclick={aplicarFiltros}>
          Aplicar filtros
        </button>
      </div>
    </div>
  </div>

  {#if errorGeneral && !modalCrearAbierto && !modalEditarAbierto && !modalResetAbierto}
    <div class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorGeneral}</div>
  {/if}

  <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-slate-200 text-sm">
        <thead class="bg-slate-50 text-left text-slate-600">
          <tr>
            <th class="px-4 py-3 font-semibold">Nombre</th>
            <th class="px-4 py-3 font-semibold">Correo</th>
            <th class="px-4 py-3 font-semibold">Rol</th>
            <th class="px-4 py-3 font-semibold">Estado</th>
            <th class="px-4 py-3 font-semibold">Actualizado</th>
            <th class="px-4 py-3 font-semibold text-right">Acciones</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          {#if data.usuarios.length === 0}
            <tr>
              <td colspan="6" class="px-4 py-10 text-center text-slate-500">No se encontraron usuarios.</td>
            </tr>
          {:else}
            {#each data.usuarios as usuario (usuario.id)}
              <tr class="hover:bg-slate-50/70">
                <td class="px-4 py-3 font-medium text-slate-900">{formatearTextoVisible(usuario.nombre)}</td>
                <td class="px-4 py-3 text-slate-700">{usuario.email}</td>
                <td class="px-4 py-3"><RoleBadge rol={usuario.rol} /></td>
                <td class="px-4 py-3">
                  <BadgeEstado activo={usuario.activo} />
                </td>
                <td class="px-4 py-3 text-slate-600">{formatoFecha(usuario.updatedAt)}</td>
                <td class="px-4 py-3">
                  <div class="flex justify-end gap-2">
                    <button type="button" class="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-50" title="Editar" aria-label="Editar usuario" onclick={() => abrirEditar(usuario)}>
                      <Pencil class="h-4 w-4" />
                    </button>
                    <button type="button" class="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-50" title="Restablecer contrase�a" aria-label="Restablecer contrase�a" onclick={() => abrirReset(usuario)}>
                      <KeyRound class="h-4 w-4" />
                    </button>
                    <form method="POST" action="?/cerrarSesiones" use:enhance={() => {
                      procesandoCerrarSesiones = usuario.id
                      return async ({ update, result }) => {
                        procesandoCerrarSesiones = null
                        await update()
                        if (result.type === 'success' && result.data && 'exito' in result.data) {
                          mostrarToast(String(result.data.exito), 'exito')
                        } else if (result.type === 'failure' && result.data && 'error' in result.data) {
                          mostrarToast(String(result.data.error), 'error')
                        }
                      }
                    }}>
                      <input type="hidden" name="id" value={usuario.id} />
                      <button type="submit" class="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-50" title="Cerrar sesiones" aria-label="Cerrar sesiones" disabled={procesandoCerrarSesiones === usuario.id}>
                        <ShieldOff class="h-4 w-4" />
                      </button>
                    </form>
                    <button type="button" class="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-50" title={usuario.activo ? 'Desactivar' : 'Activar'} aria-label={usuario.activo ? 'Desactivar usuario' : 'Activar usuario'} onclick={() => abrirAlternar(usuario)}>
                      <Power class="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </div>

  <PermisosMatrix />
</div>

{#if modalCrearAbierto}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">Nuevo usuario</h2>
      <p class="mt-1 text-sm text-slate-600">La contrase�a se guardar� de forma segura (hash).</p>
      <form method="POST" action="?/crear" class="mt-4 space-y-4" use:enhance={() => {
        procesandoCrear = true
        return async ({ update }) => { procesandoCrear = false; await update() }
      }}>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-nombre">Nombre</label>
          <input id="crear-nombre" name="nombre" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={nombreCrear} required />
          {#if erroresCrear?.nombre}<p class="mt-1 text-xs text-red-600">{erroresCrear.nombre}</p>{/if}
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-email">Correo</label>
          <input id="crear-email" name="email" type="email" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={emailCrear} required />
          {#if erroresCrear?.email}<p class="mt-1 text-xs text-red-600">{erroresCrear.email}</p>{/if}
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-rol">Rol</label>
            <select id="crear-rol" name="rol" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={rolCrear}>
              <option value="ADMIN">Administrador</option>
              <option value="FARMACEUTICO">Farmac�utico</option>
              <option value="CAJERO">Cajero</option>
            </select>
            {#if erroresCrear?.rol}<p class="mt-1 text-xs text-red-600">{erroresCrear.rol}</p>{/if}
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-activo">Estado</label>
            <select id="crear-activo" name="activo" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={activoCrear}>
              <option value={true}>Activo</option>
              <option value={false}>Inactivo</option>
            </select>
          </div>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-password">Contrase�a</label>
          <input id="crear-password" name="password" type="password" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={passwordCrear} required minlength={8} maxlength={100} autocomplete="new-password" />
          {#if erroresCrear?.password}<p class="mt-1 text-xs text-red-600">{erroresCrear.password}</p>{/if}
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="crear-confirmacion">Confirmar contrase�a</label>
          <input id="crear-confirmacion" name="confirmacion" type="password" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={confirmacionCrear} required minlength={8} maxlength={100} autocomplete="new-password" />
          {#if erroresCrear?.confirmacion}<p class="mt-1 text-xs text-red-600">{erroresCrear.confirmacion}</p>{/if}
        </div>
        {#if errorGeneral && modalCrearAbierto}
          <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorGeneral}</div>
        {/if}
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50" onclick={() => (modalCrearAbierto = false)}>Cancelar</button>
          <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" disabled={procesandoCrear}>
            {procesandoCrear ? 'Guardando...' : 'Crear usuario'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

{#if modalEditarAbierto && (usuarioEditando || form?.id)}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">Editar usuario</h2>
      <p class="mt-1 text-sm text-slate-600">La contrase�a no se muestra ni se edita aqu�.</p>
      <form method="POST" action="?/actualizar" class="mt-4 space-y-4" use:enhance={() => {
        procesandoEditar = true
        return async ({ update }) => { procesandoEditar = false; await update() }
      }}>
        <input type="hidden" name="id" value={usuarioEditando?.id ?? form?.id} />
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="editar-nombre">Nombre</label>
          <input id="editar-nombre" name="nombre" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={nombreEditar} required />
          {#if erroresEditar?.nombre}<p class="mt-1 text-xs text-red-600">{erroresEditar.nombre}</p>{/if}
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="editar-email">Correo</label>
          <input id="editar-email" name="email" type="email" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={emailEditar} required />
          {#if erroresEditar?.email}<p class="mt-1 text-xs text-red-600">{erroresEditar.email}</p>{/if}
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700" for="editar-rol">Rol</label>
            <select id="editar-rol" name="rol" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={rolEditar}>
              <option value="ADMIN">Administrador</option>
              <option value="FARMACEUTICO">Farmac�utico</option>
              <option value="CAJERO">Cajero</option>
            </select>
            {#if erroresEditar?.rol}<p class="mt-1 text-xs text-red-600">{erroresEditar.rol}</p>{/if}
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-slate-700" for="editar-activo">Estado</label>
            <select id="editar-activo" name="activo" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={activoEditar}>
              <option value={true}>Activo</option>
              <option value={false}>Inactivo</option>
            </select>
          </div>
        </div>
        {#if errorGeneral && modalEditarAbierto}
          <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorGeneral}</div>
        {/if}
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50" onclick={() => { modalEditarAbierto = false; usuarioEditando = null }}>Cancelar</button>
          <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" disabled={procesandoEditar}>
            {procesandoEditar ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

{#if modalResetAbierto && (usuarioReset || form?.id)}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">Restablecer contrase�a</h2>
      <p class="mt-1 text-sm text-slate-600">
        Usuario: <span class="font-medium text-slate-800">{usuarioReset?.nombre ?? 'Seleccionado'}</span>. Se cerrar�n sus sesiones activas.
      </p>
      <form method="POST" action="?/resetPassword" class="mt-4 space-y-4" use:enhance={() => {
        procesandoReset = true
        return async ({ update }) => { procesandoReset = false; await update() }
      }}>
        <input type="hidden" name="id" value={usuarioReset?.id ?? form?.id} />
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="reset-password">Nueva contrase�a</label>
          <input id="reset-password" name="password" type="password" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={passwordReset} required minlength={8} maxlength={100} autocomplete="new-password" />
          {#if erroresReset?.password}<p class="mt-1 text-xs text-red-600">{erroresReset.password}</p>{/if}
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700" for="reset-confirmacion">Confirmar contrase�a</label>
          <input id="reset-confirmacion" name="confirmacion" type="password" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" bind:value={confirmacionReset} required minlength={8} maxlength={100} autocomplete="new-password" />
          {#if erroresReset?.confirmacion}<p class="mt-1 text-xs text-red-600">{erroresReset.confirmacion}</p>{/if}
        </div>
        {#if errorGeneral && modalResetAbierto}
          <div class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorGeneral}</div>
        {/if}
        <div class="flex justify-end gap-3 pt-2">
          <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50" onclick={() => { modalResetAbierto = false; usuarioReset = null }}>Cancelar</button>
          <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" disabled={procesandoReset}>
            {procesandoReset ? 'Guardando...' : 'Restablecer contrase�a'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

{#if modalConfirmarAbierto && usuarioAlternar}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
      <h2 class="text-lg font-semibold text-slate-900">{usuarioAlternar.activo ? 'Desactivar usuario' : 'Activar usuario'}</h2>
      <p class="mt-2 text-sm text-slate-600">
        {#if usuarioAlternar.activo}
          �Desactivar a <span class="font-medium">{usuarioAlternar.nombre}</span>? El usuario no podr� iniciar sesi�n y sus sesiones activas se cerrar�n.
        {:else}
          �Activar a <span class="font-medium">{usuarioAlternar.nombre}</span>?
        {/if}
      </p>
      <div class="mt-5 flex justify-end gap-3">
        <button type="button" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50" onclick={() => { modalConfirmarAbierto = false; usuarioAlternar = null }}>Cancelar</button>
        <form method="POST" action="?/alternarActivo" use:enhance={() => {
          procesandoAlternar = true
          return async ({ update }) => { procesandoAlternar = false; await update() }
        }}>
          <input type="hidden" name="id" value={usuarioAlternar.id} />
          <input type="hidden" name="activoActual" value={String(usuarioAlternar.activo)} />
          <button type="submit" class={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${usuarioAlternar.activo ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}`} disabled={procesandoAlternar}>
            {procesandoAlternar ? 'Procesando...' : (usuarioAlternar.activo ? 'Desactivar' : 'Activar')}
          </button>
        </form>
      </div>
    </div>
  </div>
{/if}

<style>
  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
      animation: none !important;
    }
  }
</style>

