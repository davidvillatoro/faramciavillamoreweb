<script lang="ts">
  import TarjetaAcceso from '#lib/components/auth/TarjetaAcceso.svelte'
  import type { PageProps } from './$types'

  let { form }: PageProps = $props()
</script>

<svelte:head>
  <title>Iniciar sesión | VillaMore</title>
</svelte:head>

<div class="pagina-login">
  <div class="fondo-decoracion fondo-decoracion-uno" aria-hidden="true"></div>
  <div class="fondo-decoracion fondo-decoracion-dos" aria-hidden="true"></div>
  <div class="contenedor">
    <TarjetaAcceso {form} />
  </div>
</div>

<style>
  .pagina-login {
    position: relative;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem;
    background:
      radial-gradient(ellipse at top left, rgba(20, 184, 166, 0.1), transparent 45%),
      radial-gradient(ellipse at bottom right, rgba(59, 130, 246, 0.1), transparent 45%),
      #f4f8fb;
    overflow: hidden;
  }

  .fondo-decoracion {
    position: absolute;
    border-radius: 999px;
    filter: blur(2px);
    pointer-events: none;
  }

  .fondo-decoracion-uno {
    width: 320px;
    height: 320px;
    top: -80px;
    left: -60px;
    background: rgba(20, 184, 166, 0.08);
  }

  .fondo-decoracion-dos {
    width: 260px;
    height: 260px;
    right: -40px;
    bottom: -60px;
    background: rgba(59, 130, 246, 0.08);
  }

  .contenedor {
    position: relative;
    z-index: 1;
    width: 100%;
    display: flex;
    justify-content: center;
  }
</style>
