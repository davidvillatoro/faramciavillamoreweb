<script lang="ts">
  import OndaFarmacia from './OndaFarmacia.svelte'
  import FormularioLogin from './FormularioLogin.svelte'

  type DatosFormulario = { error?: string; email?: string } | null | undefined

  let {
    form,
  }: {
    form?: DatosFormulario
  } = $props()
</script>

<div class="tarjeta">
  <div class="mitad mitad-ilustracion">
    <div class="marca">
      <img
        src="/logo/villamore.jpeg"
        alt="Logo VillaMore"
        class="logo"
        width="56"
        height="56"
      />
      <div class="marca-texto">
        <span class="marca-nombre">VillaMore</span>
        <span class="marca-sub">Farmacia</span>
      </div>
    </div>

    <div class="ilustracion-contenedor">
      <OndaFarmacia />
    </div>

    <p class="lema">Cuidamos de ti, siempre cerca.</p>
  </div>

  <div class="mitad mitad-formulario">
    <div class="panel-formulario">
      <p class="etiqueta">Bienvenido</p>
      <h1 class="titulo">Iniciar sesión</h1>
      <p class="subtitulo">Ingresa tus credenciales para acceder al sistema.</p>

      <div class="formulario-envuelto">
        <FormularioLogin {form} />
      </div>
    </div>
  </div>
</div>

<style>
  .tarjeta {
    width: min(980px, 94vw);
    min-height: 580px;
    display: flex;
    border-radius: 1.75rem;
    overflow: hidden;
    background: #ffffff;
    box-shadow:
      0 20px 60px rgba(27, 42, 74, 0.14),
      0 4px 16px rgba(27, 42, 74, 0.06);
    animation: entrada-tarjeta 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .mitad {
    width: 50%;
    padding: 2.5rem;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
  }

  .mitad-ilustracion {
    background: linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%);
    justify-content: space-between;
    gap: 1.25rem;
    border-right: 1px solid #e6eef5;
    animation: deslizar-izquierda 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .marca {
    display: inline-flex;
    align-items: center;
    gap: 0.85rem;
  }

  .logo {
    width: 56px;
    height: 56px;
    border-radius: 1rem;
    object-fit: cover;
    box-shadow: 0 8px 20px rgba(20, 184, 166, 0.18);
    border: 1px solid rgba(0, 0, 0, 0.04);
  }

  .marca-texto {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
  }

  .marca-nombre {
    font-size: 1.4rem;
    font-weight: 700;
    color: #1b2a4a;
    letter-spacing: -0.01em;
  }

  .marca-sub {
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #5f7a8a;
    margin-top: 0.2rem;
  }

  .ilustracion-contenedor {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 280px;
    animation: flotar 700ms ease-out 120ms both;
  }

  .ilustracion-contenedor :global(.onda-farmacia) {
    width: 100%;
    max-width: 420px;
    height: auto;
    filter: drop-shadow(0 10px 24px rgba(27, 42, 74, 0.08));
  }

  .lema {
    margin: 0;
    font-size: 0.95rem;
    color: #5f7a8a;
    text-align: center;
    font-weight: 500;
  }

  .mitad-formulario {
    background: linear-gradient(160deg, #0f9f8e 0%, #2f7fd8 100%);
    justify-content: center;
    align-items: center;
    position: relative;
    animation: deslizar-derecha 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .mitad-formulario::before {
    content: '';
    position: absolute;
    top: -80px;
    right: -80px;
    width: 220px;
    height: 220px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    pointer-events: none;
  }

  .mitad-formulario::after {
    content: '';
    position: absolute;
    bottom: -60px;
    left: -40px;
    width: 180px;
    height: 180px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    pointer-events: none;
  }

  .panel-formulario {
    width: 100%;
    max-width: 380px;
    position: relative;
    z-index: 1;
    animation: aparecer-contenido 700ms ease-out 140ms both;
  }

  .etiqueta {
    margin: 0 0 0.5rem;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.78);
  }

  .titulo {
    margin: 0;
    font-size: 2rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: -0.01em;
  }

  .subtitulo {
    margin: 0.6rem 0 2rem;
    font-size: 0.95rem;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.84);
  }

  .formulario-envuelto {
    width: 100%;
  }

  @keyframes entrada-tarjeta {
    from {
      opacity: 0;
      transform: translateY(18px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes deslizar-izquierda {
    from {
      opacity: 0;
      transform: translateX(-16px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes deslizar-derecha {
    from {
      opacity: 0;
      transform: translateX(16px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes aparecer-contenido {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes flotar {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 860px) {
    .tarjeta {
      flex-direction: column;
      min-height: auto;
    }

    .mitad {
      width: 100%;
      padding: 2rem 1.5rem;
    }

    .mitad-ilustracion {
      border-right: none;
      border-bottom: 1px solid #e6eef5;
      min-height: 260px;
    }

    .ilustracion-contenedor {
      min-height: 200px;
    }
  }
</style>

