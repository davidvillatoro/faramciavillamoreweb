<script lang="ts">
  import { enhance } from '$app/forms'

  type DatosFormulario = { error?: string; email?: string }

  let {
    form,
    onCambiarACuenta,
  }: {
    form?: DatosFormulario | null
    onCambiarACuenta: () => void
  } = $props()

  let enviando = $state(false)
</script>

<form
  method="POST"
  action="?/login"
  class="space-y-5"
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
      autocomplete="current-password"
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
    {enviando ? 'Ingresando…' : 'Ingresar'}
  </button>

  <button
    type="button"
    onclick={onCambiarACuenta}
    class="w-full rounded-lg border px-4 py-2.5 text-sm font-medium transition hover:bg-accent"
  >
    Crear Cuenta
  </button>
</form>
