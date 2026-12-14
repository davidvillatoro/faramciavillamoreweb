<script lang="ts">
  import TarjetaAcceso from '#lib/components/auth/TarjetaAcceso.svelte'
  import Logo from '#lib/components/Logo.svelte'
  import type { PageProps } from './$types'

  let { form }: PageProps = $props()
</script>

<div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10">
  <Logo />
  <TarjetaAcceso {form} />
</div>
