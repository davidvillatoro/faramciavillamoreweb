<script lang="ts">
  import ArrowLeft from 'lucide-svelte/icons/arrow-left';
  import Clock from 'lucide-svelte/icons/clock';
  import Lock from 'lucide-svelte/icons/lock';
  import { rolTieneAcceso } from '#lib/config/navegacion.js';
  import EtiquetaEstado from './EtiquetaEstado.svelte';

  type Usuario = NonNullable<App.Locals['usuario']>;

  let {
    idSeccion,
    titulo,
    usuario,
  }: {
    idSeccion: string;
    titulo: string;
    usuario: Usuario;
  } = $props();

  let permitido = $derived(rolTieneAcceso(usuario.rol, idSeccion));
</script>

{#if permitido}
  <section class="tarjeta mx-auto max-w-2xl p-8 sm:p-10">
    <EtiquetaEstado tono="teal">
      <Clock size={13} strokeWidth={1.9} />
      Próximamente
    </EtiquetaEstado>
    <h2 class="mt-5 text-2xl font-semibold tracking-[-0.025em] text-foreground">{titulo}</h2>
    <p class="mt-3 max-w-prose text-sm leading-6 text-muted-foreground">
      Esta sección está prevista para una próxima especificación. No hay acciones disponibles
      todavía.
    </p>
    <a href="/" class="boton boton-secundario mt-7">
      <ArrowLeft size={16} strokeWidth={1.9} />
      Volver al inicio
    </a>
  </section>
{:else}
  <section class="tarjeta mx-auto max-w-2xl p-8 sm:p-10">
    <EtiquetaEstado tono="peligro">
      <Lock size={13} strokeWidth={1.9} />
      Acceso restringido
    </EtiquetaEstado>
    <h2 class="mt-5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
      No tienes permiso para ver {titulo}
    </h2>
    <p class="mt-3 max-w-prose text-sm leading-6 text-muted-foreground">
      Tu rol actual es <strong class="font-semibold text-foreground">{usuario.rol}</strong>. Consulta
      con un administrador si necesitas acceso.
    </p>
    <a href="/" class="boton boton-primario mt-7">
      <ArrowLeft size={16} strokeWidth={1.9} />
      Volver al inicio
    </a>
  </section>
{/if}
