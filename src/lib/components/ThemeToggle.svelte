<script lang="ts">
  import { onMount } from 'svelte';
  import Moon from 'lucide-svelte/icons/moon';
  import Sun from 'lucide-svelte/icons/sun';

  type Tema = 'light' | 'dark';

  const CLAVE_TEMA = 'villamore-tema';

  let tema = $state<Tema>('light');
  let etiqueta = $derived(tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');

  onMount(() => {
    tema = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  function aplicarTema(valorTema: Tema): void {
    tema = valorTema;
    document.documentElement.classList.toggle('dark', valorTema === 'dark');
    document.documentElement.style.colorScheme = valorTema;

    try {
      window.localStorage.setItem(CLAVE_TEMA, valorTema);
    } catch {
      return;
    }
  }

  function cambiarTema(): void {
    aplicarTema(tema === 'dark' ? 'light' : 'dark');
  }
</script>

<button
  type="button"
  onclick={cambiarTema}
  class="boton boton-fantasma boton-icono"
  aria-label={etiqueta}
  title={etiqueta}
>
  {#if tema === 'dark'}
    <Sun size={18} strokeWidth={1.8} />
  {:else}
    <Moon size={18} strokeWidth={1.8} />
  {/if}
</button>
