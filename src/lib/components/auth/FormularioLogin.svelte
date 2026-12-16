<script lang="ts">
  import { enhance } from '$app/forms'

  type DatosFormulario = { error?: string; email?: string }

  let {
    form,
  }: {
    form?: DatosFormulario | null
  } = $props()

  let enviando = $state(false)
</script>

<form
  method="POST"
  action="?/login"
  class="formulario"
  aria-busy={enviando}
  use:enhance={() => {
    enviando = true
    return async ({ update }) => {
      enviando = false
      await update()
    }
  }}
>
  <div class="campo">
    <label class="etiqueta" for="email">Correo electrónico</label>
    <input
      id="email"
      name="email"
      type="email"
      required
      autocomplete="email"
      value={form?.email ?? ''}
      placeholder="correo@ejemplo.com"
      class="entrada"
      disabled={enviando}
    />
  </div>

  <div class="campo">
    <label class="etiqueta" for="password">Contraseña</label>
    <input
      id="password"
      name="password"
      type="password"
      required
      autocomplete="current-password"
      placeholder="Ingresa tu contraseña"
      class="entrada"
      disabled={enviando}
    />
  </div>

  {#if form?.error}
    <p class="error" role="alert">
      {form.error}
    </p>
  {/if}

  <button type="submit" disabled={enviando} class="boton-ingresar">
    {#if enviando}
      <span class="spinner" aria-hidden="true"></span>
      <span>Iniciando sesión...</span>
    {:else}
      <span>Ingresar</span>
      <svg class="icono-flecha" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M4 10h11m0 0-4-4m4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    {/if}
  </button>

  {#if enviando}
    <div class="estado-carga" aria-live="polite">
      <span class="spinner-grande" aria-hidden="true"></span>
      <p class="texto-carga">Verificando credenciales...</p>
    </div>
  {/if}
</form>

<style>
  .formulario {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }

  .campo {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .etiqueta {
    font-size: 0.88rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.95);
  }

  .entrada {
    width: 100%;
    box-sizing: border-box;
    padding: 0.85rem 1rem;
    border-radius: 0.85rem;
    border: 1px solid rgba(255, 255, 255, 0.28);
    background: rgba(255, 255, 255, 0.16);
    color: #ffffff;
    font-size: 0.95rem;
    outline: none;
    backdrop-filter: blur(4px);
    transition:
      border-color 180ms ease,
      box-shadow 180ms ease,
      background-color 180ms ease,
      transform 180ms ease;
  }

  .entrada::placeholder {
    color: rgba(255, 255, 255, 0.55);
  }

  .entrada:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.2);
  }

  .entrada:focus {
    border-color: rgba(255, 255, 255, 0.75);
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.22);
  }

  .entrada:disabled {
    opacity: 0.72;
    cursor: not-allowed;
  }

  .error {
    margin: 0;
    padding: 0.8rem 1rem;
    border-radius: 0.8rem;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 180, 180, 0.55);
    color: #ffe7e7;
    font-size: 0.88rem;
    line-height: 1.45;
  }

  .boton-ingresar {
    margin-top: 0.5rem;
    width: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.7rem;
    padding: 0.9rem 1.2rem;
    border: none;
    border-radius: 0.9rem;
    background: #ffffff;
    color: #1b6f7a;
    font-size: 0.96rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 8px 20px rgba(10, 30, 60, 0.12);
    transition:
      transform 180ms ease,
      box-shadow 180ms ease,
      opacity 180ms ease;
  }

  .boton-ingresar:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 12px 28px rgba(10, 30, 60, 0.18);
  }

  .boton-ingresar:active:not(:disabled) {
    transform: translateY(0);
  }

  .boton-ingresar:disabled {
    cursor: wait;
    opacity: 0.92;
  }

  .icono-flecha {
    width: 20px;
    height: 20px;
    transition: transform 180ms ease;
  }

  .boton-ingresar:hover:not(:disabled) .icono-flecha {
    transform: translateX(4px);
  }

  .spinner {
    width: 22px;
    height: 22px;
    border-radius: 999px;
    border: 3px solid rgba(27, 111, 122, 0.2);
    border-top-color: #14b8a6;
    border-right-color: #2f7fd8;
    animation: girar 0.8s linear infinite;
    flex-shrink: 0;
  }

  .estado-carga {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.85rem;
    padding: 1.25rem 1rem 0.25rem;
    animation: aparecer 220ms ease-out;
  }

  .spinner-grande {
    width: 64px;
    height: 64px;
    border-radius: 999px;
    border: 5px solid rgba(255, 255, 255, 0.25);
    border-top-color: #ffffff;
    border-right-color: #a7f3d0;
    box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.08);
    animation: girar 0.85s linear infinite;
  }

  .texto-carga {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.92);
    letter-spacing: 0.01em;
  }

  @keyframes girar {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes aparecer {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
