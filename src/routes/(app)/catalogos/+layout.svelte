<script lang="ts">
  import { page } from '$app/state'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  let rutaActual = $derived(page.url.pathname)

  const secciones = [
    { titulo: 'Categorías', href: '/catalogos/categorias' },
    { titulo: 'Laboratorios', href: '/catalogos/laboratorios' },
    { titulo: 'Componentes', href: '/catalogos/componentes' },
    { titulo: 'Unidades de medida', href: '/catalogos/unidades-medida' },
    { titulo: 'Tipos de presentación', href: '/catalogos/tipos-presentacion' },
  ]
</script>

<div class="space-y-6">
  <section>
    <p class="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
      Catálogos
    </p>
    <h2 class="mt-1 text-xl font-semibold text-foreground">Catálogos base</h2>
    <p class="mt-1 text-sm text-muted-foreground">
      Administra las tablas auxiliares de la farmacia.
    </p>
  </section>

  <nav
    class="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
    aria-label="Secciones de catálogos"
  >
    {#each secciones as seccion (seccion.href)}
      <a
        href={seccion.href}
        aria-current={rutaActual === seccion.href ? 'page' : undefined}
        class="shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition {rutaActual ===
        seccion.href
          ? 'border-primary bg-primary text-primary-foreground'
          : 'bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'}"
      >
        {seccion.titulo}
      </a>
    {/each}
  </nav>

  {@render children()}
</div>
