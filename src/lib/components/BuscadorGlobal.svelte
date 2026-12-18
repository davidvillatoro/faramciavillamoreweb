<script lang="ts">
  import { goto } from '$app/navigation';
  import type { ComponentType } from 'svelte';
  import ArrowRight from 'lucide-svelte/icons/arrow-right';
  import CornerDownLeft from 'lucide-svelte/icons/corner-down-left';
  import Package from 'lucide-svelte/icons/package';
  import Receipt from 'lucide-svelte/icons/receipt';
  import Search from 'lucide-svelte/icons/search';
  import Users from 'lucide-svelte/icons/users';
  import Boxes from 'lucide-svelte/icons/boxes';
  import type { SeccionNavegacion } from '#lib/config/navegacion.js';
  import { modalAccesible } from '#lib/acciones/modal.js';

  type ResultadoBuscador = {
    id: string;
    titulo: string;
    descripcion: string;
    href: string;
    icono: ComponentType;
    grupo: string;
  };

  let {
    abierto = $bindable(false),
    secciones = [],
  }: {
    abierto?: boolean;
    secciones?: SeccionNavegacion[];
  } = $props();

  let consulta = $state('');
  let indiceActivo = $state(0);

  const modulosConBusqueda = [
    { id: 'productos', titulo: 'Productos', href: '/productos', icono: Package },
    { id: 'clientes', titulo: 'Clientes', href: '/clientes', icono: Users },
    { id: 'ventas', titulo: 'Ventas', href: '/ventas', icono: Receipt },
    { id: 'inventario', titulo: 'Inventario', href: '/inventario', icono: Boxes },
  ];

  function normalizar(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .trim();
  }

  let seccionesDisponibles = $derived(secciones.filter((seccion) => !seccion.proximamente));

  let resultados = $derived.by<ResultadoBuscador[]>(() => {
    const termino = normalizar(consulta);
    const coincidencias: ResultadoBuscador[] = [];

    if (termino === '') {
      for (const seccion of seccionesDisponibles) {
        coincidencias.push({
          id: `seccion-${seccion.id}`,
          titulo: seccion.titulo,
          descripcion: seccion.grupo,
          href: seccion.href,
          icono: seccion.icono,
          grupo: 'Secciones',
        });
      }
      return coincidencias;
    }

    for (const seccion of seccionesDisponibles) {
      const texto = normalizar(`${seccion.titulo} ${seccion.grupo} ${seccion.id}`);
      if (texto.includes(termino)) {
        coincidencias.push({
          id: `seccion-${seccion.id}`,
          titulo: seccion.titulo,
          descripcion: seccion.grupo,
          href: seccion.href,
          icono: seccion.icono,
          grupo: 'Secciones',
        });
      }
    }

    const idsDisponibles = new Set(seccionesDisponibles.map((seccion) => seccion.id));
    if (idsDisponibles.has('punto-venta')) {
      const textoAccion = normalizar('nueva venta cobrar punto de venta pos');
      if (textoAccion.includes(termino)) {
        coincidencias.push({
          id: 'accion-nueva-venta',
          titulo: 'Nueva venta',
          descripcion: 'Abrir el punto de venta',
          href: '/pos',
          icono: Receipt,
          grupo: 'Acciones',
        });
      }
    }

    if (consulta.trim().length >= 2) {
      const terminoLimpio = consulta.trim();
      for (const modulo of modulosConBusqueda) {
        if (!idsDisponibles.has(modulo.id)) continue;
        const url = `${modulo.href}?q=${encodeURIComponent(terminoLimpio)}`;
        coincidencias.push({
          id: `buscar-${modulo.id}`,
          titulo: `Buscar «${terminoLimpio}» en ${modulo.titulo}`,
          descripcion: 'Usar la búsqueda del módulo',
          href: url,
          icono: modulo.icono,
          grupo: 'Buscar en módulos',
        });
      }
    }

    return coincidencias.slice(0, 12);
  });

  let resultadoActivo = $derived(resultados[indiceActivo] ?? null);

  $effect(() => {
    consulta;
    indiceActivo = 0;
  });

  $effect(() => {
    if (indiceActivo >= resultados.length) {
      indiceActivo = Math.max(0, resultados.length - 1);
    }
  });

  function cerrar(): void {
    abierto = false;
  }

  async function abrirResultado(resultado: ResultadoBuscador): Promise<void> {
    abierto = false;
    await goto(resultado.href);
  }

  function alTeclear(evento: KeyboardEvent): void {
    if (resultados.length === 0) return;

    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      indiceActivo = (indiceActivo + 1) % resultados.length;
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      indiceActivo = (indiceActivo - 1 + resultados.length) % resultados.length;
    } else if (evento.key === 'Enter' && resultadoActivo) {
      evento.preventDefault();
      void abrirResultado(resultadoActivo);
    }
  }
</script>

{#if abierto}
  <div
    class="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh] sm:pt-[16vh]"
    role="presentation"
    use:modalAccesible={{ alCerrar: cerrar }}
  >
    <button
      type="button"
      aria-label="Cerrar buscador"
      tabindex="-1"
      data-cerrar-modal
      onclick={cerrar}
      class="absolute inset-0 cursor-default bg-slate-950/40 backdrop-blur-[2px]"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buscador global"
      tabindex="-1"
      class="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-[var(--shadow-modal)] focus:outline-none"
    >
      <div class="flex items-center gap-3 border-b border-border px-4">
        <Search size={18} strokeWidth={1.8} class="shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          data-autofocus
          type="text"
          bind:value={consulta}
          onkeydown={alTeclear}
          placeholder="Buscar sección o acción..."
          autocomplete="off"
          spellcheck="false"
          class="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-foreground outline-none placeholder:text-muted-foreground"
          role="combobox"
          aria-expanded="true"
          aria-controls="lista-resultados-buscador"
          aria-autocomplete="list"
          aria-activedescendant={resultadoActivo ? `resultado-buscador-${indiceActivo}` : undefined}
        />
        <kbd
          class="hidden shrink-0 rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold text-muted-foreground sm:block"
        >
          Esc
        </kbd>
      </div>

      <div
        id="lista-resultados-buscador"
        role="listbox"
        aria-label="Resultados"
        class="max-h-[min(58vh,420px)] overflow-y-auto p-2"
      >
        {#if resultados.length === 0}
          <div class="flex flex-col items-center gap-1.5 px-6 py-10 text-center">
            <span class="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Search size={18} strokeWidth={1.8} />
            </span>
            <p class="mt-1 text-sm font-medium text-foreground">Sin coincidencias</p>
            <p class="text-xs text-muted-foreground">
              Prueba con el nombre de un módulo o escribe al menos dos letras.
            </p>
          </div>
        {:else}
          {#each resultados as resultado, indice (resultado.id)}
            {@const esActivo = indice === indiceActivo}
            {@const Icono = resultado.icono}
            {#if indice === 0 || resultados[indice - 1]?.grupo !== resultado.grupo}
              <p class="px-3 pt-2.5 pb-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                {resultado.grupo}
              </p>
            {/if}
            <button
              type="button"
              id={`resultado-buscador-${indice}`}
              role="option"
              aria-selected={esActivo}
              onclick={() => void abrirResultado(resultado)}
              onmouseenter={() => (indiceActivo = indice)}
              class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100 {esActivo
                ? 'bg-accent text-foreground'
                : 'text-foreground hover:bg-muted'}"
            >
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-lg {esActivo
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'}"
              >
                <Icono size={16} strokeWidth={1.9} />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{resultado.titulo}</span>
                <span class="mt-0.5 block truncate text-xs text-muted-foreground">
                  {resultado.descripcion}
                </span>
              </span>
              {#if esActivo}
                <CornerDownLeft size={14} strokeWidth={1.9} class="shrink-0 text-muted-foreground" aria-hidden="true" />
              {:else}
                <ArrowRight size={14} strokeWidth={1.9} class="shrink-0 text-muted-foreground/50" aria-hidden="true" />
              {/if}
            </button>
          {/each}
        {/if}
      </div>

      <div class="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2.5 text-[0.6875rem] text-muted-foreground">
        <span>↑ ↓ para navegar · Enter para abrir</span>
        <span class="hidden sm:inline">Esc para cerrar</span>
      </div>
    </div>
  </div>
{/if}
