<script lang="ts">
  import Clock from 'lucide-svelte/icons/clock'
  import Lock from 'lucide-svelte/icons/lock'
  import { rolTieneAcceso } from '#lib/config/navegacion.js'

  type Usuario = NonNullable<App.Locals['usuario']>

  let {
    idSeccion,
    titulo,
    usuario,
  }: {
    idSeccion: string
    titulo: string
    usuario: Usuario
  } = $props()

  let permitido = $derived(rolTieneAcceso(usuario.rol, idSeccion))
</script>

{#if permitido}
  <section class="mx-auto max-w-3xl rounded-2xl border bg-card p-8 text-card-foreground shadow-sm">
    <span class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide text-villamore-turquesa">
      <Clock size={14} strokeWidth={1.8} />
      Próximamente
    </span>
    <h2 class="mt-5 text-2xl font-semibold text-foreground">{titulo}</h2>
    <p class="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
      Esta sección está prevista para una próxima especificación. No hay acciones disponibles todavía.
    </p>
    <a href="/" class="mt-6 inline-flex rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent">
      Volver al inicio
    </a>
  </section>
{:else}
  <section class="mx-auto max-w-3xl rounded-2xl border bg-card p-8 text-card-foreground shadow-sm">
    <span class="inline-flex items-center gap-2 rounded-full border border-destructive/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-destructive">
      <Lock size={14} strokeWidth={1.8} />
      Acceso restringido
    </span>
    <h2 class="mt-5 text-2xl font-semibold text-foreground">No tienes permiso para ver {titulo}</h2>
    <p class="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
      Tu rol actual es <strong class="text-foreground">{usuario.rol}</strong>. Consulta con un administrador si necesitas acceso.
    </p>
    <a href="/" class="mt-6 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90">
      Volver al inicio
    </a>
  </section>
{/if}
