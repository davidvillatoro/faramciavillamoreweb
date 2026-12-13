<script lang="ts">
  let {
    activo,
    etiquetaActivo = 'Activo',
    etiquetaInactivo = 'Inactivo',
  }: {
    activo: boolean
    etiquetaActivo?: string
    etiquetaInactivo?: string
  } = $props()
</script>

<span
  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold {activo
    ? 'border-villamore-turquesa/40 bg-accent text-accent-foreground'
    : 'border-border bg-muted text-muted-foreground'}"
>
  <span
    class="size-1.5 rounded-full {activo ? 'bg-villamore-turquesa' : 'bg-muted-foreground/60'}"
    aria-hidden="true"
  ></span>
  {activo ? etiquetaActivo : etiquetaInactivo}
</span>
