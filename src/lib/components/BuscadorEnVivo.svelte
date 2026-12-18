<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Search from 'lucide-svelte/icons/search';
  import X from 'lucide-svelte/icons/x';

  let {
    valor = $bindable(''),
    nombre = 'q',
    placeholder = 'Buscar...',
    etiqueta = 'Buscar',
    minimo = 2,
    retrasoMs = 300,
  }: {
    valor?: string;
    nombre?: string;
    placeholder?: string;
    etiqueta?: string;
    minimo?: number;
    retrasoMs?: number;
  } = $props();

  let temporizador: ReturnType<typeof setTimeout> | undefined;

  function construirUrl(termino: string): string {
    const url = new URL(page.url.href);
    if (termino === '') {
      url.searchParams.delete(nombre);
    } else {
      url.searchParams.set(nombre, termino);
    }
    url.searchParams.delete('pagina');
    return `${url.pathname}${url.search}`;
  }

  async function aplicarBusqueda(termino: string): Promise<void> {
    const terminoNormalizado = termino.trim();
    const actual = (page.url.searchParams.get(nombre) ?? '').trim();
    if (terminoNormalizado === actual) return;
    if (terminoNormalizado !== '' && terminoNormalizado.length < minimo) return;

    await goto(construirUrl(terminoNormalizado), {
      replace: true,
      reset: false,
    });
  }

  function programarBusqueda(): void {
    clearTimeout(temporizador);
    const termino = valor;
    temporizador = setTimeout(() => {
      void aplicarBusqueda(termino);
    }, retrasoMs);
  }

  function alEscribir(evento: Event): void {
    valor = (evento.currentTarget as HTMLInputElement).value;
    programarBusqueda();
  }

  function limpiar(): void {
    clearTimeout(temporizador);
    valor = '';
    void aplicarBusqueda('');
  }

  function alTeclear(evento: KeyboardEvent): void {
    if (evento.key === 'Escape' && valor !== '') {
      evento.preventDefault();
      limpiar();
    }
  }
</script>

<div class="relative w-full">
  <Search
    size={16}
    strokeWidth={1.8}
    class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
    aria-hidden="true"
  />
  <label class="sr-only" for={nombre}>{etiqueta}</label>
  <input
    id={nombre}
    name={nombre}
    type="search"
    {placeholder}
    value={valor}
    oninput={alEscribir}
    onkeydown={alTeclear}
    autocomplete="off"
    class="campo pr-10 pl-9"
  />
  {#if valor !== ''}
    <button
      type="button"
      aria-label="Limpiar búsqueda"
      title="Limpiar búsqueda"
      onclick={limpiar}
      class="boton boton-fantasma boton-icono boton-sm absolute top-1/2 right-2 -translate-y-1/2"
    >
      <X size={14} strokeWidth={1.8} />
    </button>
  {/if}
</div>
