<script lang="ts">
  import LogOut from 'lucide-svelte/icons/log-out';
  import Logo from '#lib/components/Logo.svelte';
  import NavItem from '#lib/components/NavItem.svelte';
  import {
    gruposNavegacion,
    navegacionPorRol,
    type SeccionNavegacion,
  } from '#lib/config/navegacion.js';

  type Usuario = NonNullable<App.Locals['usuario']>;

  let {
    usuario,
    rutaActual,
    alNavegar,
  }: { usuario: Usuario; rutaActual: string; alNavegar?: () => void } = $props();

  let secciones = $derived(navegacionPorRol(usuario.rol));
  let inicial = $derived(usuario.nombre.trim().charAt(0).toUpperCase() || 'U');

  function coincideRuta(seccion: SeccionNavegacion, ruta: string): boolean {
    if (seccion.id === 'inicio') return ruta === '/';
    if (seccion.href === '/catalogos/categorias') return ruta.startsWith('/catalogos');
    return ruta === seccion.href || ruta.startsWith(`${seccion.href}/`);
  }

  let idActivo = $derived.by(() => {
    const coincidencias = secciones
      .filter((seccion) => coincideRuta(seccion, rutaActual))
      .sort((a, b) => b.href.length - a.href.length);
    return coincidencias[0]?.id ?? '';
  });
</script>

<aside
  class="flex h-full min-h-0 w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
>
  <div class="flex h-16 shrink-0 items-center px-5">
    <a
      href="/"
      onclick={() => alNavegar?.()}
      class="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
    >
      <Logo sobreOscuro />
    </a>
  </div>

  <nav
    class="flex-1 space-y-6 overflow-y-auto px-3 py-4"
    aria-label="Navegación principal"
  >
    {#each gruposNavegacion as grupo (grupo)}
      {@const seccionesGrupo = secciones.filter((seccion) => seccion.grupo === grupo)}
      {#if seccionesGrupo.length > 0}
        <div>
          <p class="px-3 pb-2 text-[0.625rem] font-semibold tracking-[0.16em] text-sidebar-muted/70 uppercase">
            {grupo}
          </p>
          <div class="space-y-1">
            {#each seccionesGrupo as seccion (seccion.id)}
              <NavItem {seccion} activo={seccion.id === idActivo} {alNavegar} />
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  </nav>

  <div class="shrink-0 border-t border-sidebar-border p-4">
    <div class="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
      <span
        class="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-sm font-semibold text-teal-200 ring-1 ring-teal-400/20"
      >
        {inicial}
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-sidebar-foreground">
          {usuario.nombre}
        </span>
        <span class="block truncate text-xs text-sidebar-muted">{usuario.email}</span>
      </span>
    </div>

    <div class="mt-3 flex items-center justify-between gap-3">
      <span
        class="rounded-full border border-sidebar-border px-2 py-1 text-[0.625rem] font-semibold tracking-[0.08em] text-sidebar-muted uppercase"
      >
        {usuario.rol}
      </span>
      <form method="POST" action="/?/logout">
        <button
          type="submit"
          class="boton boton-sm border-transparent bg-transparent text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <LogOut size={15} strokeWidth={1.8} />
          Cerrar sesión
        </button>
      </form>
    </div>
  </div>
</aside>
