<script lang="ts">
  import { page } from '$app/state'
  import AppSidebar from '#lib/components/AppSidebar.svelte'
  import AppTopbar from '#lib/components/AppTopbar.svelte'
  import Toasts from '#lib/components/Toasts.svelte'
  import { navegacionPorRol } from '#lib/config/navegacion.js'
  import type { LayoutProps } from './$types'

  let { children, data }: LayoutProps = $props()

  let rutaActual = $derived(page.url.pathname)
  let titulo = $derived(
    navegacionPorRol(data.usuario.rol).find((seccion) => seccion.href === rutaActual)?.titulo ??
      'Inicio',
  )
</script>

<svelte:head>
  <title>VillaMore</title>
</svelte:head>

<div class="flex min-h-screen bg-background text-foreground">
  <AppSidebar usuario={data.usuario} {rutaActual} />

  <div class="flex min-w-0 flex-1 flex-col">
    <AppTopbar usuario={data.usuario} {titulo} />
    <main class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
      {@render children()}
    </main>
  </div>

  <Toasts />
</div>
