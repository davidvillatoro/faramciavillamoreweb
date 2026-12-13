<script lang="ts">
  import Bell from 'lucide-svelte/icons/bell'
  import Logo from '#lib/components/Logo.svelte'
  import ThemeToggle from '#lib/components/ThemeToggle.svelte'

  type Usuario = NonNullable<App.Locals['usuario']>

  let { usuario, titulo = 'Inicio' }: { usuario: Usuario; titulo?: string } = $props()
  let inicial = $derived(usuario.nombre.trim().charAt(0).toUpperCase() || 'U')
</script>

<header class="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
  <div class="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6">
    <div class="flex min-w-0 items-center gap-3">
      <div class="lg:hidden"><Logo mostrarTexto={false} /></div>
      <div class="min-w-0">
        <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">VillaMore</p>
        <h1 class="truncate text-lg font-semibold text-foreground">{titulo}</h1>
      </div>
    </div>

    <div class="flex items-center gap-3">
      <ThemeToggle />

      <button
        type="button"
        disabled
        class="hidden rounded-lg border p-2.5 text-muted-foreground disabled:cursor-not-allowed disabled:opacity-55 sm:inline-flex"
        title="Próximamente"
        aria-label="Notificaciones"
      >
        <Bell size={18} strokeWidth={1.8} />
      </button>

      <div class="flex items-center gap-3 rounded-xl border bg-card px-2 py-1.5 text-card-foreground">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {inicial}
        </span>
        <span class="hidden min-w-0 pr-2 sm:block">
          <span class="block max-w-32 truncate text-sm font-semibold">{usuario.nombre}</span>
          <span class="block max-w-32 truncate text-xs text-muted-foreground">{usuario.rol}</span>
        </span>
      </div>
    </div>
  </div>
</header>
