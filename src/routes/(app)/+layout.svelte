<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import { page } from '$app/state';
  import AppSidebar from '#lib/components/AppSidebar.svelte';
  import AppTopbar from '#lib/components/AppTopbar.svelte';
  import BuscadorGlobal from '#lib/components/BuscadorGlobal.svelte';
  import Toasts from '#lib/components/Toasts.svelte';
  import { transicionLateral } from '#lib/animaciones.js';
  import { modalAccesible } from '#lib/acciones/modal.js';
  import { navegacionPorRol } from '#lib/config/navegacion.js';
  import type { LayoutProps } from './$types';

  let { children, data }: LayoutProps = $props();

  let rutaActual = $derived(page.url.pathname);
  let secciones = $derived(navegacionPorRol(data.usuario.rol));
  let esPantallaPOS = $derived(rutaActual.startsWith('/pos'));
  let menuAbierto = $state(false);
  let buscadorAbierto = $state(false);
  let duracionFondo = $derived(prefersReducedMotion.current ? 0 : 160);

  function obtenerTitulo(ruta: string): string {
    if (ruta === '/') return 'Inicio';
    if (ruta.startsWith('/catalogos')) {
      return 'Catálogos';
    }

    const coincidencias = secciones
      .filter((seccion) => {
        if (seccion.id === 'inicio') return false;
        return ruta === seccion.href || ruta.startsWith(`${seccion.href}/`);
      })
      .sort((a, b) => b.href.length - a.href.length);

    return coincidencias[0]?.titulo ?? 'Inicio';
  }

  let titulo = $derived(obtenerTitulo(rutaActual));

  $effect(() => {
    rutaActual;
    menuAbierto = false;
    buscadorAbierto = false;
  });

  function alTeclearGlobal(evento: KeyboardEvent): void {
    if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === 'k') {
      evento.preventDefault();
      buscadorAbierto = !buscadorAbierto;
    }
  }

  function cerrarMenu(): void {
    menuAbierto = false;
  }
</script>

<svelte:head>
  <title>VillaMore</title>
</svelte:head>

<svelte:window onkeydown={alTeclearGlobal} />

<div class="flex min-h-screen bg-background text-foreground">
  {#if !esPantallaPOS}
    <div class="hidden lg:flex lg:shrink-0">
      <AppSidebar usuario={data.usuario} {rutaActual} />
    </div>
  {/if}

  <div class="flex min-w-0 flex-1 flex-col">
    <AppTopbar
      usuario={data.usuario}
      {titulo}
      {esPantallaPOS}
      alAbrirMenu={() => (menuAbierto = true)}
      alAbrirBuscador={() => (buscadorAbierto = true)}
    />
    <main
      class={esPantallaPOS
        ? 'flex w-full flex-1 flex-col'
        : 'mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'}
    >
      <div class="transicion-modulo flex min-h-0 flex-1 flex-col">
        {#key rutaActual}
          {@render children()}
        {/key}
      </div>
    </main>
  </div>

  {#if menuAbierto}
    <div
      class="fixed inset-0 z-50 flex"
      role="presentation"
      use:modalAccesible={{ alCerrar: cerrarMenu }}
    >
      <button
        type="button"
        aria-label="Cerrar menú"
        tabindex="-1"
        data-cerrar-modal
        onclick={cerrarMenu}
        transition:fade={{ duration: duracionFondo }}
        class="absolute inset-0 cursor-default bg-slate-950/50 backdrop-blur-[2px]"
      ></button>
      <div class="relative z-10 h-dvh max-h-dvh w-72" transition:transicionLateral>
        <AppSidebar usuario={data.usuario} {rutaActual} alNavegar={cerrarMenu} />
      </div>
    </div>
  {/if}

  <BuscadorGlobal bind:abierto={buscadorAbierto} {secciones} />
  <Toasts />
</div>
