<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'

  type TipoCampo = 'text' | 'email' | 'tel' | 'search' | 'textarea'

  let {
    etiqueta,
    nombre,
    valor = $bindable(''),
    tipo = 'text',
    placeholder = '',
    requerido = false,
    ayuda = '',
    error = '',
    maxlength,
    autocomplete,
    filas = 3,
    deshabilitado = false,
  }: {
    etiqueta: string
    nombre: string
    valor?: string
    tipo?: TipoCampo
    placeholder?: string
    requerido?: boolean
    ayuda?: string
    error?: string
    maxlength?: number
    autocomplete?: HTMLInputAttributes['autocomplete']
    filas?: number
    deshabilitado?: boolean
  } = $props()

  let idCampo = $derived(nombre)
  let idAyuda = $derived(`${nombre}-ayuda`)
  let idError = $derived(`${nombre}-error`)
  let descripcionIds = $derived(
    [ayuda ? idAyuda : '', error ? idError : ''].filter(Boolean).join(' ') || undefined,
  )

  const clasesCampo =
    'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60'
</script>

<div class="space-y-1.5">
  <label class="text-sm font-medium" for={idCampo}>
    {etiqueta}{#if requerido}<span class="text-destructive" aria-hidden="true"> *</span>{/if}
  </label>

  {#if tipo === 'textarea'}
    <textarea
      id={idCampo}
      name={nombre}
      rows={filas}
      {placeholder}
      required={requerido}
      disabled={deshabilitado}
      aria-invalid={error ? true : undefined}
      aria-describedby={descripcionIds}
      class={clasesCampo}
      oninput={(evento) => (valor = evento.currentTarget.value)}>{valor}</textarea
    >
  {:else}
    <input
      id={idCampo}
      name={nombre}
      type={tipo}
      {placeholder}
      required={requerido}
      disabled={deshabilitado}
      {maxlength}
      {autocomplete}
      aria-invalid={error ? true : undefined}
      aria-describedby={descripcionIds}
      class={clasesCampo}
      value={valor}
      oninput={(evento) => (valor = evento.currentTarget.value)}
    />
  {/if}

  {#if ayuda && !error}
    <p id={idAyuda} class="text-xs text-muted-foreground">{ayuda}</p>
  {/if}

  {#if error}
    <p id={idError} class="text-xs font-medium text-destructive" role="alert">{error}</p>
  {/if}
</div>
