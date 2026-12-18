<script lang="ts">
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();

  let rutaActual = $derived(page.url.pathname);

  const secciones = [
    { titulo: 'Categorías', href: '/catalogos/categorias' },
    { titulo: 'Laboratorios', href: '/catalogos/laboratorios' },
    { titulo: 'Componentes', href: '/catalogos/componentes' },
    { titulo: 'Unidades de medida', href: '/catalogos/unidades-medida' },
    { titulo: 'Tipos de presentación', href: '/catalogos/tipos-presentacion' },
  ];
</script>

<div class="space-y-6">
  <section>
    <h2 class="titulo-pagina">Catálogos base</h2>
    <p class="subtitulo-pagina mt-2">
      Administra las tablas auxiliares de la farmacia: categorías, laboratorios y presentaciones.
    </p>
  </section>

  <nav
    class="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 shadow-[var(--shadow-card)]"
    aria-label="Secciones de catálogos"
  >
    {#each secciones as seccion (seccion.href)}
      <a
        href={seccion.href}
        aria-current={rutaActual === seccion.href ? 'page' : undefined}
        class="shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-[background-color,color] duration-150 {rutaActual ===
        seccion.href
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
      >
        {seccion.titulo}
      </a>
    {/each}
  </nav>

  {@render children()}
</div>
