<script lang="ts">
  import EtiquetaEstado from './EtiquetaEstado.svelte';

  let {
    activo,
    etiquetaActivo = 'Activo',
    etiquetaInactivo = 'Inactivo',
  }: {
    activo: boolean;
    etiquetaActivo?: string;
    etiquetaInactivo?: string;
  } = $props();
</script>

<EtiquetaEstado tono={activo ? 'exito' : 'neutro'} punto>
  {activo ? etiquetaActivo : etiquetaInactivo}
</EtiquetaEstado>
