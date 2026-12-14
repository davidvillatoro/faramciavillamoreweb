<script lang="ts">
  import OndaFarmacia from './OndaFarmacia.svelte'
  import FormularioLogin from './FormularioLogin.svelte'
  import FormularioRegistro from './FormularioRegistro.svelte'

  type DatosFormulario = { error?: string; email?: string; nombre?: string } | null | undefined

  let {
    form,
  }: {
    form?: DatosFormulario
  } = $props()

  let modo = $state<'login' | 'registro'>('login')
  let pendiente = $state<'derecha' | 'izquierda' | null>(null)

  function cambiar(): void {
    modo = modo === 'login' ? 'registro' : 'login'
    pendiente = modo === 'registro' ? 'derecha' : 'izquierda'
  }

  $effect(() => {
    if (!pendiente) return
    const id = requestAnimationFrame(() => (pendiente = null))
    return () => cancelAnimationFrame(id)
  })
</script>

<div class="tarjeta">
  <svg class="onda-svg" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
    <path
      d="M0 8 C 25 0, 75 16, 100 8"
      fill="none"
      stroke="rgba(255, 255, 255, 0.9)"
      stroke-width="3"
      vector-effect="non-scaling-stroke"
    />
  </svg>

  <div class="mitad mitad-izquierda">
    {#if modo === 'login'}
      <div class="contenido" class:pendiente={pendiente === 'derecha'}>
        <OndaFarmacia />
      </div>
    {:else}
      <div class="contenido" class:pendiente={pendiente === 'derecha'}>
        <FormularioRegistro {form} onCambiarAInicioSesion={cambiar} />
      </div>
    {/if}
  </div>

  <div class="mitad mitad-derecha">
    {#if modo === 'login'}
      <div class="contenido" class:pendiente={pendiente === 'izquierda'}>
        <FormularioLogin {form} onCambiarACuenta={cambiar} />
      </div>
    {:else}
      <div class="contenido" class:pendiente={pendiente === 'izquierda'}>
        <OndaFarmacia />
      </div>
    {/if}
  </div>
</div>

<style>
  .tarjeta {
    position: relative;
    width: min(940px, 94vw);
    min-height: 560px;
    border-radius: 2rem;
    overflow: hidden;
    display: flex;
  }

  .onda-svg {
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 16px;
    transform: translateY(-50%);
    pointer-events: none;
  }

  .mitad {
    width: 50%;
    padding: 2rem;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .mitad-izquierda {
    background: #ffffff;
  }

  .mitad-derecha {
    background: linear-gradient(160deg, #10b981 0%, #3b82f6 100%);
  }

  .contenido {
    width: 100%;
    transition: transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .contenido.pendiente {
    transform: translateX(100%);
  }

  .mitad-derecha .contenido.pendiente {
    transform: translateX(-100%);
  }
</style>
