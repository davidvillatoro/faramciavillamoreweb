<script lang="ts">
  import '../app.css'
  import type { LayoutProps } from './$types'

  let { children }: LayoutProps = $props()

  function manejarPageshow(evento: PageTransitionEvent) {
    if (evento.persisted) {
      location.reload()
    }
  }
</script>

<svelte:window onpageshow={manejarPageshow} />

{@render children()}
