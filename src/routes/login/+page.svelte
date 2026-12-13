<script lang="ts">
  import { enhance } from '$app/forms'
  import Logo from '#lib/components/Logo.svelte'
  import type { PageProps } from './$types'

  let { form }: PageProps = $props()
  let enviando = $state(false)
</script>

<section class="flex min-h-screen items-center justify-center bg-background px-4 py-10">
  <div class="w-full max-w-md rounded-2xl border bg-card p-8 text-card-foreground shadow-xl">
    <div class="mb-8 flex flex-col items-center gap-4 text-center">
      <Logo />
      <div>
        <h1 class="text-2xl font-semibold text-foreground">Acceso a la aplicación</h1>
        <p class="mt-2 text-sm text-muted-foreground">Farmacia VillaMore</p>
      </div>
    </div>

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
        <p class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" aria-live="polite">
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
    </form>
  </div>
</section>
