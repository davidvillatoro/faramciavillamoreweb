<script lang="ts">
  import EtiquetaEstado from './EtiquetaEstado.svelte';

  let { rol }: { rol: 'ADMIN' | 'CAJERO' | 'FARMACEUTICO' } = $props();

  const tonos = {
    ADMIN: 'teal',
    CAJERO: 'neutro',
    FARMACEUTICO: 'exito',
  } as const;

  const etiquetas: Record<string, string> = {
    ADMIN: 'Administrador',
    CAJERO: 'Cajero',
    FARMACEUTICO: 'Farmacéutico',
  };
</script>

<EtiquetaEstado tono={tonos[rol] ?? 'neutro'}>
  {etiquetas[rol] ?? rol}
</EtiquetaEstado>
