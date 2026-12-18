<script lang="ts">
  import { enhance } from '$app/forms';
  import ArrowRight from 'lucide-svelte/icons/arrow-right';
  import LoaderCircle from 'lucide-svelte/icons/loader-circle';

  type DatosFormulario = { error?: string; email?: string };

  let { form }: { form?: DatosFormulario | null } = $props();

  let enviando = $state(false);
</script>

<form
  method="POST"
  action="?/login"
  class="flex flex-col gap-5"
  aria-busy={enviando}
  use:enhance={() => {
    enviando = true;
    return async ({ update }) => {
      enviando = false;
      await update();
    };
  }}
>
  <div>
    <label class="campo-etiqueta" for="email">Correo electrónico</label>
    <input
      id="email"
      name="email"
      type="email"
      required
      autocomplete="email"
      value={form?.email ?? ''}
      placeholder="correo@ejemplo.com"
      class="campo"
      disabled={enviando}
    />
  </div>

  <div>
    <label class="campo-etiqueta" for="password">Contraseña</label>
    <input
      id="password"
      name="password"
      type="password"
      required
      autocomplete="current-password"
      placeholder="Ingresa tu contraseña"
      class="campo"
      disabled={enviando}
    />
  </div>

  {#if form?.error}
    <p
      class="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive-soft px-3.5 py-3 text-sm leading-5 text-destructive"
      role="alert"
    >
      {form.error}
    </p>
  {/if}

  <button type="submit" disabled={enviando} class="boton boton-primario boton-lg mt-1 w-full">
    {#if enviando}
      <LoaderCircle size={18} strokeWidth={2} class="animate-spin" aria-hidden="true" />
      <span>Iniciando sesión…</span>
    {:else}
      <span>Ingresar</span>
      <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
    {/if}
  </button>

  {#if enviando}
    <p class="text-center text-xs text-muted-foreground" aria-live="polite">
      Verificando credenciales…
    </p>
  {/if}
</form>
