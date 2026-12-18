<script lang="ts">
  import TarjetaAcceso from '#lib/components/auth/TarjetaAcceso.svelte';
  import type { PageProps } from './$types';

  let { form }: PageProps = $props();
</script>

<svelte:head>
  <title>Iniciar sesión | VillaMore</title>
</svelte:head>

<div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
  <div
    class="pointer-events-none absolute inset-0 opacity-70"
    aria-hidden="true"
    style="background:
      radial-gradient(ellipse 60% 50% at 15% 0%, color-mix(in srgb, var(--primary) 9%, transparent), transparent 70%),
      radial-gradient(ellipse 50% 45% at 100% 100%, color-mix(in srgb, var(--success) 8%, transparent), transparent 70%);"
  ></div>
  <div class="relative z-10 flex w-full justify-center">
    <TarjetaAcceso {form} />
  </div>
</div>
