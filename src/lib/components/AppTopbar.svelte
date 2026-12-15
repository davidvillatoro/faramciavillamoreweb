<script lang="ts">
  import Bell from 'lucide-svelte/icons/bell'
  import House from 'lucide-svelte/icons/house'
  import Menu from 'lucide-svelte/icons/menu'
  import Logo from '#lib/components/Logo.svelte'
  import ThemeToggle from '#lib/components/ThemeToggle.svelte'

  type Usuario = NonNullable<App.Locals['usuario']>

  let {
    usuario,
    titulo = 'Inicio',
    esPantallaPOS = false,
    alAbrirMenu,
  }: {
    usuario: Usuario
    titulo?: string
    esPantallaPOS?: boolean
    alAbrirMenu?: () => void
  } = $props()
  let inicial = $derived(usuario.nombre.trim().charAt(0).toUpperCase() || 'U')
</script>

<header class="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
  <div class="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6">
    <div class="flex min-w-0 items-center gap-3">
      {#if esPantallaPOS}
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-lg border p-2.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
          aria-label="Abrir menú"
          onclick={() => alAbrirMenu?.()}
        >
          <Menu size={18} strokeWidth={1.8} />
        </button>
        <a
          href="/"
          class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
          aria-label="Ir al inicio"
        >
          <House size={16} strokeWidth={1.8} />
          <span class="hidden sm:inline">Inicio</span>
        </a>
      {:else}
        <div class="lg:hidden"><Logo mostrarTexto={false} /></div>
      {/if}
      <div class="min-w-0">
        <p class="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">VillaMore</p>
        <h1 class="truncate text-lg font-semibold text-foreground">{titulo}</h1>
      </div>
    </div>

    <div class="flex items-center gap-3">
      <ThemeToggle />

      <button
        type="button"
        class="relative inline-flex items-center justify-center rounded-lg border p-2.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
        aria-label="Notificaciones"
      >
        <Bell size={18} strokeWidth={1.8} />
        <span
          class="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-villamore-turquesa ring-2 ring-background"
          aria-hidden="true"
        ></span>
      </button>

      <div class="flex items-center gap-3 rounded-xl border bg-card px-2 py-1.5 text-card-foreground">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {inicial}
        </span>
        <span class="hidden min-w-0 pr-2 sm:block">
          <span class="block max-w-32 truncate text-sm font-semibold">{usuario.nombre}</span>
          <span class="block max-w-32 truncate text-xs text-muted-foreground uppercase tracking-wider">{usuario.rol}</span>
        </span>
      </div>
    </div>
  </div>
</header>
