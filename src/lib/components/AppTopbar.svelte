<script lang="ts">
  import Bell from 'lucide-svelte/icons/bell';
  import Menu from 'lucide-svelte/icons/menu';
  import Search from 'lucide-svelte/icons/search';
  import Logo from '#lib/components/Logo.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';

  type Usuario = NonNullable<App.Locals['usuario']>;

  let {
    usuario,
    titulo = 'Inicio',
    esPantallaPOS = false,
    alAbrirMenu,
    alAbrirBuscador,
  }: {
    usuario: Usuario;
    titulo?: string;
    esPantallaPOS?: boolean;
    alAbrirMenu?: () => void;
    alAbrirBuscador?: () => void;
  } = $props();

  let inicial = $derived(usuario.nombre.trim().charAt(0).toUpperCase() || 'U');
</script>

<header
  class="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75"
>
  <div class="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
    <div class="flex min-w-0 items-center gap-2 sm:gap-3">
      <button
        type="button"
        class="boton boton-fantasma boton-icono {esPantallaPOS ? '' : 'lg:hidden'}"
        aria-label="Abrir menú"
        onclick={() => alAbrirMenu?.()}
      >
        <Menu size={19} strokeWidth={1.8} />
      </button>

      {#if !esPantallaPOS}
        <span class="lg:hidden"><Logo mostrarTexto={false} /></span>
      {/if}

      <div class="min-w-0">
        {#if esPantallaPOS}
          <p class="text-[0.625rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            VillaMore
          </p>
        {/if}
        <h1 class="truncate text-[0.9375rem] leading-5 font-semibold tracking-[-0.015em] text-foreground sm:text-base">
          {titulo}
        </h1>
      </div>
    </div>

    <div class="flex items-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onclick={() => alAbrirBuscador?.()}
        class="hidden h-9 w-52 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground shadow-[var(--shadow-card)] transition-[border-color,color,box-shadow] duration-150 hover:border-input hover:text-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20 focus-visible:outline-none sm:flex lg:w-64"
        aria-label="Abrir buscador global"
      >
        <Search size={15} strokeWidth={1.9} aria-hidden="true" />
        <span class="flex-1 text-left text-[0.8125rem]">Buscar...</span>
        <kbd
          class="rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold tracking-wide text-muted-foreground"
        >
          Ctrl K
        </kbd>
      </button>

      <button
        type="button"
        onclick={() => alAbrirBuscador?.()}
        class="boton boton-fantasma boton-icono sm:hidden"
        aria-label="Abrir buscador global"
      >
        <Search size={18} strokeWidth={1.8} />
      </button>

      <a
        href="/inventario/alertas"
        class="boton boton-fantasma boton-icono"
        aria-label="Ir a vencimientos y stock"
        title="Vencimientos y stock"
      >
        <Bell size={18} strokeWidth={1.8} />
      </a>

      <ThemeToggle />

      <div class="ml-1 hidden items-center gap-2.5 border-l border-border pl-3 sm:flex">
        <span
          class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
        >
          {inicial}
        </span>
        <span class="hidden min-w-0 pr-1 xl:block">
          <span class="block max-w-32 truncate text-[0.8125rem] leading-4 font-semibold text-foreground">
            {usuario.nombre}
          </span>
          <span class="block max-w-32 truncate text-[0.6875rem] leading-4 font-medium text-muted-foreground">
            {usuario.rol}
          </span>
        </span>
      </div>
    </div>
  </div>
</header>
