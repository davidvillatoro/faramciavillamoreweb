<script lang="ts">
  import { onMount } from 'svelte'
  import Moon from 'lucide-svelte/icons/moon'
  import Sun from 'lucide-svelte/icons/sun'

  type Tema = 'light' | 'dark'

  const CLAVE_TEMA = 'villamore-tema'

  let tema = $state<Tema>('dark')
  let etiqueta = $derived(tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro')

  onMount(() => {
    tema = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  })

  function aplicarTema(valorTema: Tema): void {
    tema = valorTema
    document.documentElement.classList.toggle('dark', valorTema === 'dark')
    document.documentElement.style.colorScheme = valorTema

    try {
      window.localStorage.setItem(CLAVE_TEMA, valorTema)
    } catch {
      return
    }
  }

  function cambiarTema(): void {
    aplicarTema(tema === 'dark' ? 'light' : 'dark')
  }
</script>

<button
  type="button"
  onclick={cambiarTema}
  class="rounded-lg border p-2.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground motion-safe:hover:scale-[1.03]"
  title={etiqueta}
  aria-label={etiqueta}
  aria-pressed={tema === 'dark'}
>
  {#if tema === 'dark'}
    <Sun size={18} strokeWidth={1.8} />
  {:else}
    <Moon size={18} strokeWidth={1.8} />
  {/if}
</button>
