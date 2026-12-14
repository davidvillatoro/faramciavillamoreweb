<script lang="ts">
  let {
    componentes,
    seleccionados,
  }: {
    componentes: { id: string; nombre: string }[]
    seleccionados: string[]
  } = $props()
</script>

<div class="space-y-2">
  {#if componentes.length === 0}
    <p class="text-sm text-muted-foreground">
      No hay componentes activos disponibles.
    </p>
  {:else}
    {#each componentes as componente (componente.id)}
      <label class="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="componenteIds"
          value={componente.id}
          checked={seleccionados.includes(componente.id)}
          class="size-4 rounded border-input accent-villamore-turquesa"
        />
        {componente.nombre}
      </label>
    {/each}
  {/if}
</div>
