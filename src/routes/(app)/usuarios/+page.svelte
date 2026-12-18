<script lang="ts">
  import { enhance } from '$app/forms';
  import KeyRound from 'lucide-svelte/icons/key-round';
  import Pencil from 'lucide-svelte/icons/pencil';
  import Plus from 'lucide-svelte/icons/plus';
  import Power from 'lucide-svelte/icons/power';
  import ShieldOff from 'lucide-svelte/icons/shield-off';
  import BadgeEstado from '#lib/components/BadgeEstado.svelte';
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte';
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte';
  import FormularioModal from '#lib/components/FormularioModal.svelte';
  import RoleBadge from '#lib/components/RoleBadge.svelte';
  import PermisosMatrix from '#lib/components/PermisosMatrix.svelte';
  import { mostrarToast } from '#lib/toast.svelte.js';
  import { formatearTextoVisible } from '#lib/texto.js';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();

  type Usuario = (typeof data.usuarios)[number];

  let terminoBusqueda = $state('');
  let filtroRol = $state('TODOS');
  let filtroActivo = $state('todos');

  let modalCrearAbierto = $state(false);
  let modalEditarAbierto = $state(false);
  let modalResetAbierto = $state(false);
  let modalConfirmarAbierto = $state(false);

  let usuarioEditando = $state<Usuario | null>(null);
  let usuarioReset = $state<Usuario | null>(null);
  let usuarioAlternar = $state<Usuario | null>(null);

  let nombreCrear = $state('');
  let emailCrear = $state('');
  let rolCrear = $state<'ADMIN' | 'CAJERO' | 'FARMACEUTICO'>('CAJERO');
  let activoCrear = $state(true);
  let passwordCrear = $state('');
  let confirmacionCrear = $state('');

  let nombreEditar = $state('');
  let emailEditar = $state('');
  let rolEditar = $state<'ADMIN' | 'CAJERO' | 'FARMACEUTICO'>('CAJERO');
  let activoEditar = $state(true);

  let passwordReset = $state('');
  let confirmacionReset = $state('');

  let procesandoCrear = $state(false);
  let procesandoEditar = $state(false);
  let procesandoReset = $state(false);
  let procesandoAlternar = $state(false);
  let procesandoCerrarSesiones = $state<string | null>(null);
  let formularioAvisado: unknown = null;

  let errorGeneral = $derived(form && 'error' in form ? (form.error as string) : undefined);
  let erroresCrear = $derived(
    form && 'crearAbierto' in form && 'errores' in form
      ? (form.errores as Record<string, string>)
      : undefined,
  );
  let erroresEditar = $derived(
    form && 'actualizarAbierto' in form && 'errores' in form
      ? (form.errores as Record<string, string>)
      : undefined,
  );
  let erroresReset = $derived(
    form && 'resetAbierto' in form && 'errores' in form
      ? (form.errores as Record<string, string>)
      : undefined,
  );

  $effect(() => {
    terminoBusqueda = data.busqueda;
    filtroRol = data.filtroRol;
    filtroActivo = data.filtroActivo;
  });

  $effect(() => {
    if (form && 'crearAbierto' in form && form.crearAbierto) {
      modalCrearAbierto = true;
      nombreCrear = (form.nombre as string) ?? '';
      emailCrear = (form.email as string) ?? '';
      rolCrear = ((form.rol as any) ?? 'CAJERO');
      activoCrear = (form.activo as boolean) ?? true;
      passwordCrear = '';
      confirmacionCrear = '';
    }
  });

  $effect(() => {
    if (form && 'actualizarAbierto' in form && form.actualizarAbierto) {
      modalEditarAbierto = true;
      if (!usuarioEditando && form.id) {
        usuarioEditando = data.usuarios.find((u) => u.id === form.id) ?? null;
      }
      nombreEditar = (form.nombre as string) ?? usuarioEditando?.nombre ?? '';
      emailEditar = (form.email as string) ?? usuarioEditando?.email ?? '';
      rolEditar = ((form.rol as any) ?? usuarioEditando?.rol ?? 'CAJERO');
      activoEditar = (form.activo as boolean) ?? usuarioEditando?.activo ?? true;
    }
  });

  $effect(() => {
    if (form && 'resetAbierto' in form && form.resetAbierto) {
      modalResetAbierto = true;
      if (!usuarioReset && form.id) {
        usuarioReset = data.usuarios.find((u) => u.id === form.id) ?? null;
      }
      passwordReset = '';
      confirmacionReset = '';
    }
  });

  $effect(() => {
    if (!form || form === formularioAvisado) return;
    if ('exito' in form && form.exito) {
      mostrarToast(form.exito as string, 'exito');
      modalCrearAbierto = false;
      modalEditarAbierto = false;
      modalResetAbierto = false;
      modalConfirmarAbierto = false;
      usuarioEditando = null;
      usuarioReset = null;
      usuarioAlternar = null;
      passwordCrear = '';
      confirmacionCrear = '';
      passwordReset = '';
      confirmacionReset = '';
    } else if (
      'error' in form &&
      form.error &&
      !('crearAbierto' in form) &&
      !('actualizarAbierto' in form) &&
      !('resetAbierto' in form)
    ) {
      mostrarToast(form.error as string, 'error');
    }
    formularioAvisado = form;
  });

  function enlaceFiltros(): string {
    const params = new URLSearchParams();
    if (terminoBusqueda.trim()) params.set('q', terminoBusqueda.trim());
    if (filtroRol !== 'TODOS') params.set('rol', filtroRol);
    if (filtroActivo !== 'todos') params.set('activo', filtroActivo);
    const qs = params.toString();
    return qs ? `?${qs}` : '/usuarios';
  }

  function aplicarFiltros() {
    window.location.href = enlaceFiltros();
  }

  function abrirCrear() {
    nombreCrear = '';
    emailCrear = '';
    rolCrear = 'CAJERO';
    activoCrear = true;
    passwordCrear = '';
    confirmacionCrear = '';
    modalCrearAbierto = true;
  }

  function abrirEditar(usuario: Usuario) {
    usuarioEditando = usuario;
    nombreEditar = formatearTextoVisible(usuario.nombre);
    emailEditar = usuario.email;
    rolEditar = usuario.rol;
    activoEditar = usuario.activo;
    modalEditarAbierto = true;
  }

  function abrirReset(usuario: Usuario) {
    usuarioReset = usuario;
    passwordReset = '';
    confirmacionReset = '';
    modalResetAbierto = true;
  }

  function abrirAlternar(usuario: Usuario) {
    usuarioAlternar = usuario;
    modalConfirmarAbierto = true;
  }

  function formatoFecha(fecha: Date | string): string {
    return new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(fecha),
    );
  }
</script>

<svelte:head>
  <title>Usuarios | VillaMore</title>
</svelte:head>

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Usuarios</h2>
      <p class="subtitulo-pagina mt-2">Gestiona cuentas, roles y acceso al sistema.</p>
    </div>
    <button type="button" onclick={abrirCrear} class="boton boton-primario">
      <Plus size={16} strokeWidth={2} />
      Nuevo usuario
    </button>
  </section>

  <form method="GET" class="tarjeta p-4">
    <div class="grid gap-3 md:grid-cols-[1fr_190px_190px_auto]">
      <label class="block">
        <span class="campo-etiqueta">Buscar</span>
        <BuscadorEnVivo
          nombre="q"
          valor={terminoBusqueda}
          placeholder="Nombre o correo…"
          etiqueta="Buscar usuario"
        />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Rol</span>
        <select class="campo" bind:value={filtroRol}>
          <option value="TODOS">Todos</option>
          <option value="ADMIN">Administrador</option>
          <option value="FARMACEUTICO">Farmacéutico</option>
          <option value="CAJERO">Cajero</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Estado</span>
        <select class="campo" bind:value={filtroActivo}>
          <option value="todos">Todos</option>
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
        </select>
      </label>
      <div class="flex items-end">
        <button type="button" class="boton boton-secundario w-full md:w-auto" onclick={aplicarFiltros}>
          Aplicar filtros
        </button>
      </div>
    </div>
  </form>

  {#if errorGeneral && !modalCrearAbierto && !modalEditarAbierto && !modalResetAbierto}
    <div
      class="rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 text-sm text-destructive"
      role="alert"
    >
      {errorGeneral}
    </div>
  {/if}

  <section class="tarjeta overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[860px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Actualizado</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {#if data.usuarios.length === 0}
            <tr>
              <td colspan="6" class="px-5 py-14 text-center">
                <p class="text-sm font-medium text-foreground">No se encontraron usuarios.</p>
                <p class="mt-0.5 text-sm text-muted-foreground">Ajusta los filtros de búsqueda.</p>
              </td>
            </tr>
          {:else}
            {#each data.usuarios as usuario (usuario.id)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">
                  {formatearTextoVisible(usuario.nombre)}
                </td>
                <td class="tabla-celda text-muted-foreground">{usuario.email}</td>
                <td class="tabla-celda"><RoleBadge rol={usuario.rol} /></td>
                <td class="tabla-celda"><BadgeEstado activo={usuario.activo} /></td>
                <td class="tabla-celda text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatoFecha(usuario.updatedAt)}
                </td>
                <td class="tabla-celda">
                  <div class="flex justify-end gap-1.5">
                    <button
                      type="button"
                      class="boton boton-fantasma boton-icono boton-sm"
                      title="Editar"
                      aria-label="Editar usuario"
                      onclick={() => abrirEditar(usuario)}
                    >
                      <Pencil size={15} strokeWidth={1.9} />
                    </button>
                    <button
                      type="button"
                      class="boton boton-fantasma boton-icono boton-sm"
                      title="Restablecer contraseña"
                      aria-label="Restablecer contraseña"
                      onclick={() => abrirReset(usuario)}
                    >
                      <KeyRound size={15} strokeWidth={1.9} />
                    </button>
                    <form
                      method="POST"
                      action="?/cerrarSesiones"
                      use:enhance={() => {
                        procesandoCerrarSesiones = usuario.id;
                        return async ({ update, result }) => {
                          procesandoCerrarSesiones = null;
                          await update();
                          if (result.type === 'success' && result.data && 'exito' in result.data) {
                            mostrarToast(String(result.data.exito), 'exito');
                          } else if (
                            result.type === 'failure' &&
                            result.data &&
                            'error' in result.data
                          ) {
                            mostrarToast(String(result.data.error), 'error');
                          }
                        };
                      }}
                    >
                      <input type="hidden" name="id" value={usuario.id} />
                      <button
                        type="submit"
                        class="boton boton-fantasma boton-icono boton-sm"
                        title="Cerrar sesiones"
                        aria-label="Cerrar sesiones"
                        disabled={procesandoCerrarSesiones === usuario.id}
                      >
                        <ShieldOff size={15} strokeWidth={1.9} />
                      </button>
                    </form>
                    <button
                      type="button"
                      class="boton boton-icono boton-sm {usuario.activo
                        ? 'boton-peligro-suave'
                        : 'boton-secundario'}"
                      title={usuario.activo ? 'Desactivar' : 'Activar'}
                      aria-label={usuario.activo ? 'Desactivar usuario' : 'Activar usuario'}
                      onclick={() => abrirAlternar(usuario)}
                    >
                      <Power size={15} strokeWidth={1.9} />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </section>

  <PermisosMatrix />
</div>

<form
  method="POST"
  action="?/crear"
  use:enhance={() => {
    procesandoCrear = true;
    return async ({ update }) => {
      procesandoCrear = false;
      await update();
    };
  }}
>
  <FormularioModal
    bind:abrir={modalCrearAbierto}
    titulo="Nuevo usuario"
    descripcion="La contraseña se guardará de forma segura (hash)."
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
      <div>
        <label class="campo-etiqueta" for="crear-nombre">Nombre</label>
        <input
          id="crear-nombre"
          data-autofocus
          name="nombre"
          class="campo {erroresCrear?.nombre ? 'campo-con-error' : ''}"
          bind:value={nombreCrear}
          required
        />
        {#if erroresCrear?.nombre}<p class="campo-error">{erroresCrear.nombre}</p>{/if}
      </div>
      <div>
        <label class="campo-etiqueta" for="crear-email">Correo</label>
        <input
          id="crear-email"
          name="email"
          type="email"
          class="campo {erroresCrear?.email ? 'campo-con-error' : ''}"
          bind:value={emailCrear}
          required
        />
        {#if erroresCrear?.email}<p class="campo-error">{erroresCrear.email}</p>{/if}
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="campo-etiqueta" for="crear-rol">Rol</label>
          <select
            id="crear-rol"
            name="rol"
            class="campo {erroresCrear?.rol ? 'campo-con-error' : ''}"
            bind:value={rolCrear}
          >
            <option value="ADMIN">Administrador</option>
            <option value="FARMACEUTICO">Farmacéutico</option>
            <option value="CAJERO">Cajero</option>
          </select>
          {#if erroresCrear?.rol}<p class="campo-error">{erroresCrear.rol}</p>{/if}
        </div>
        <div>
          <label class="campo-etiqueta" for="crear-activo">Estado</label>
          <select id="crear-activo" name="activo" class="campo" bind:value={activoCrear}>
            <option value={true}>Activo</option>
            <option value={false}>Inactivo</option>
          </select>
        </div>
      </div>
      <div>
        <label class="campo-etiqueta" for="crear-password">Contraseña</label>
        <input
          id="crear-password"
          name="password"
          type="password"
          class="campo {erroresCrear?.password ? 'campo-con-error' : ''}"
          bind:value={passwordCrear}
          required
          minlength={8}
          maxlength={100}
          autocomplete="new-password"
        />
        {#if erroresCrear?.password}<p class="campo-error">{erroresCrear.password}</p>{/if}
      </div>
      <div>
        <label class="campo-etiqueta" for="crear-confirmacion">Confirmar contraseña</label>
        <input
          id="crear-confirmacion"
          name="confirmacion"
          type="password"
          class="campo {erroresCrear?.confirmacion ? 'campo-con-error' : ''}"
          bind:value={confirmacionCrear}
          required
          minlength={8}
          maxlength={100}
          autocomplete="new-password"
        />
        {#if erroresCrear?.confirmacion}<p class="campo-error">{erroresCrear.confirmacion}</p>{/if}
      </div>
    </div>

    {#snippet pie()}
      <button type="button" class="boton boton-secundario" onclick={() => (modalCrearAbierto = false)}>
        Cancelar
      </button>
      <button type="submit" class="boton boton-primario" disabled={procesandoCrear}>
        {procesandoCrear ? 'Guardando…' : 'Crear usuario'}
      </button>
    {/snippet}
  </FormularioModal>
</form>

{#if usuarioEditando || form?.id}
<form
  method="POST"
  action="?/actualizar"
  use:enhance={() => {
    procesandoEditar = true;
    return async ({ update }) => {
      procesandoEditar = false;
      await update();
    };
  }}
>
  <FormularioModal
    bind:abrir={modalEditarAbierto}
    titulo="Editar usuario"
    descripcion="La contraseña no se muestra ni se edita aquí."
  >
    <div class="space-y-4">
      <input type="hidden" name="id" value={usuarioEditando?.id ?? form?.id} />
      {#if errorGeneral && modalEditarAbierto}
        <p
          class="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
          role="alert"
        >
          {errorGeneral}
        </p>
      {/if}
      <div>
        <label class="campo-etiqueta" for="editar-nombre">Nombre</label>
        <input
          id="editar-nombre"
          data-autofocus
          name="nombre"
          class="campo {erroresEditar?.nombre ? 'campo-con-error' : ''}"
          bind:value={nombreEditar}
          required
        />
        {#if erroresEditar?.nombre}<p class="campo-error">{erroresEditar.nombre}</p>{/if}
      </div>
      <div>
        <label class="campo-etiqueta" for="editar-email">Correo</label>
        <input
          id="editar-email"
          name="email"
          type="email"
          class="campo {erroresEditar?.email ? 'campo-con-error' : ''}"
          bind:value={emailEditar}
          required
        />
        {#if erroresEditar?.email}<p class="campo-error">{erroresEditar.email}</p>{/if}
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="campo-etiqueta" for="editar-rol">Rol</label>
          <select
            id="editar-rol"
            name="rol"
            class="campo {erroresEditar?.rol ? 'campo-con-error' : ''}"
            bind:value={rolEditar}
          >
            <option value="ADMIN">Administrador</option>
            <option value="FARMACEUTICO">Farmacéutico</option>
            <option value="CAJERO">Cajero</option>
          </select>
          {#if erroresEditar?.rol}<p class="campo-error">{erroresEditar.rol}</p>{/if}
        </div>
        <div>
          <label class="campo-etiqueta" for="editar-activo">Estado</label>
          <select id="editar-activo" name="activo" class="campo" bind:value={activoEditar}>
            <option value={true}>Activo</option>
            <option value={false}>Inactivo</option>
          </select>
        </div>
      </div>
    </div>

    {#snippet pie()}
      <button
        type="button"
        class="boton boton-secundario"
        onclick={() => {
          modalEditarAbierto = false;
          usuarioEditando = null;
        }}
      >
        Cancelar
      </button>
      <button type="submit" class="boton boton-primario" disabled={procesandoEditar}>
        {procesandoEditar ? 'Guardando…' : 'Guardar cambios'}
      </button>
    {/snippet}
  </FormularioModal>
</form>
{/if}

{#if usuarioReset || form?.id}
<form
  method="POST"
  action="?/resetPassword"
  use:enhance={() => {
    procesandoReset = true;
    return async ({ update }) => {
      procesandoReset = false;
      await update();
    };
  }}
>
  <FormularioModal
    bind:abrir={modalResetAbierto}
    titulo="Restablecer contraseña"
    descripcion={`Usuario: ${usuarioReset?.nombre ?? 'Seleccionado'}. Se cerrarán sus sesiones activas.`}
  >
    <div class="space-y-4">
      <input type="hidden" name="id" value={usuarioReset?.id ?? form?.id} />
      {#if errorGeneral && modalResetAbierto}
        <p
          class="rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
          role="alert"
        >
          {errorGeneral}
        </p>
      {/if}
      <div>
        <label class="campo-etiqueta" for="reset-password">Nueva contraseña</label>
        <input
          id="reset-password"
          data-autofocus
          name="password"
          type="password"
          class="campo {erroresReset?.password ? 'campo-con-error' : ''}"
          bind:value={passwordReset}
          required
          minlength={8}
          maxlength={100}
          autocomplete="new-password"
        />
        {#if erroresReset?.password}<p class="campo-error">{erroresReset.password}</p>{/if}
      </div>
      <div>
        <label class="campo-etiqueta" for="reset-confirmacion">Confirmar contraseña</label>
        <input
          id="reset-confirmacion"
          name="confirmacion"
          type="password"
          class="campo {erroresReset?.confirmacion ? 'campo-con-error' : ''}"
          bind:value={confirmacionReset}
          required
          minlength={8}
          maxlength={100}
          autocomplete="new-password"
        />
        {#if erroresReset?.confirmacion}<p class="campo-error">{erroresReset.confirmacion}</p>{/if}
      </div>
    </div>

    {#snippet pie()}
      <button
        type="button"
        class="boton boton-secundario"
        onclick={() => {
          modalResetAbierto = false;
          usuarioReset = null;
        }}
      >
        Cancelar
      </button>
      <button type="submit" class="boton boton-primario" disabled={procesandoReset}>
        {procesandoReset ? 'Guardando…' : 'Restablecer contraseña'}
      </button>
    {/snippet}
  </FormularioModal>
</form>
{/if}

{#if usuarioAlternar}
  <form
    method="POST"
    action="?/alternarActivo"
    use:enhance={() => {
      procesandoAlternar = true;
      return async ({ update }) => {
        procesandoAlternar = false;
        await update();
      };
    }}
  >
    <input type="hidden" name="id" value={usuarioAlternar.id} />
    <input type="hidden" name="activoActual" value={String(usuarioAlternar.activo)} />
    <ConfirmarModal
      bind:abrir={modalConfirmarAbierto}
      titulo={usuarioAlternar.activo ? 'Desactivar usuario' : 'Activar usuario'}
      mensaje={usuarioAlternar.activo
        ? `¿Desactivar a ${usuarioAlternar.nombre}? El usuario no podrá iniciar sesión y sus sesiones activas se cerrarán.`
        : `¿Activar a ${usuarioAlternar.nombre}?`}
      textoConfirmar={usuarioAlternar.activo ? 'Desactivar' : 'Activar'}
      peligroso={usuarioAlternar.activo}
      confirmando={procesandoAlternar}
      tipoBotonConfirmar="submit"
    />
  </form>
{/if}
