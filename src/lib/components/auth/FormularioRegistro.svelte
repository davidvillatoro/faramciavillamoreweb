<script lang="ts">
  import { enhance } from '$app/forms'

  type DatosFormulario = { error?: string; email?: string; nombre?: string }

  let {
    form,
    onCambiarAInicioSesion,
  }: {
    form?: DatosFormulario | null
    onCambiarAInicioSesion: () => void
  } = $props()

  let enviando = $state(false)
</script>

<div class="forma-onda">
  <svg class="onda-forma" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 6 C 25 0, 75 12, 100 6" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" />
  </svg>

  <form
    method="POST"
    action="?/registro"
    class="mt-4 space-y-5"
    aria-busy={enviando}
    use:enhance={() => {
      enviando = true
      return async ({ update }) => {
        enviando = false
        await update()
      }
    }}
  >
    <div class="space-y-2">
      <label class="text-sm font-medium" for="nombre">Nombre</label>
      <input
        id="nombre"
        name="nombre"
        type="text"
        required
        minlength="2"
        maxlength="150"
        autocomplete="name"
        value={form?.nombre ?? ''}
        class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
      />
    </div>

    <div class="space-y-2">
      <label class="text-sm font-medium" for="email">Correo electrónico</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autocomplete="email"
        value={form?.email ?? ''}
        class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
      />
    </div>

    <div class="space-y-2">
      <label class="text-sm font-medium" for="password">Contraseña</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minlength="8"
        autocomplete="new-password"
        class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
      />
    </div>

    <div class="space-y-2">
      <label class="text-sm font-medium" for="confirmacion">Confirmar contraseña</label>
      <input
        id="confirmacion"
        name="confirmacion"
        type="password"
        required
        autocomplete="new-password"
        class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
      />
    </div>

    {#if form?.error}
      <p class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
        {form.error}
      </p>
    {/if}

    <button
      type="submit"
      disabled={enviando}
      class="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {enviando ? 'Registrando…' : 'Registrarse'}
    </button>

    <button
      type="button"
      onclick={onCambiarAInicioSesion}
      class="w-full rounded-lg border px-4 py-2.5 text-sm font-medium transition hover:bg-accent"
    >
      Iniciar Sesión
    </button>
  </form>
</div>

<style>
  .forma-onda {
    border: 2px solid var(--border);
    border-radius: 1.5rem;
    padding: 1.25rem;
    color: var(--foreground);
  }

  .onda-forma {
    width: 100%;
    height: 10px;
  }
</style>
