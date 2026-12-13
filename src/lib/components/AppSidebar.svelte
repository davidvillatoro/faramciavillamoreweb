<script lang="ts">
  import LogOut from 'lucide-svelte/icons/log-out'
  import Logo from '#lib/components/Logo.svelte'
  import NavItem from '#lib/components/NavItem.svelte'
  import { navegacionPorRol } from '#lib/config/navegacion.js'

  type Usuario = NonNullable<App.Locals['usuario']>

  let { usuario, rutaActual }: { usuario: Usuario; rutaActual: string } = $props()
  let secciones = $derived(navegacionPorRol(usuario.rol))
  let inicial = $derived(usuario.nombre.trim().charAt(0).toUpperCase() || 'U')
</script>

<aside class="hidden min-h-screen w-72 shrink-0 border-r bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
  <div class="p-5">
    <a href="/" class="inline-flex rounded-xl outline-none ring-ring transition hover:opacity-90 focus-visible:ring-2">
      <Logo />
    </a>
  </div>

  <nav class="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Navegación principal">
    {#each secciones as seccion (seccion.id)}
      <NavItem {seccion} activo={rutaActual === seccion.href} />
    {/each}
  </nav>

  <div class="border-t p-4">
    <div class="rounded-xl border bg-card p-3 text-card-foreground shadow-sm">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {inicial}
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-semibold">{usuario.nombre}</span>
          <span class="block truncate text-xs text-muted-foreground">{usuario.email}</span>
        </span>
      </div>
      <span class="mt-3 inline-flex rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {usuario.rol}
      </span>
    </div>

    <form method="POST" action="/?/logout" class="mt-3">
      <button
        type="submit"
        class="flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <LogOut size={18} strokeWidth={1.8} />
        Cerrar sesión
      </button>
    </form>
  </div>
</aside>
