<script lang="ts">
  import type { Snippet } from 'svelte';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import { formatearTextoVisible } from '#lib/texto.js';

  type Solicitud = {
    id: string;
    nombre: string;
    cantidadClientes: number;
    estado: 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO';
    createdAt: Date | string;
    updatedAt: Date | string;
  };

  let {
    filas,
    acciones,
  }: {
    filas: Solicitud[];
    acciones?: Snippet<[Solicitud]>;
  } = $props();

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha));
  }

  function etiquetaEstado(estado: Solicitud['estado']): string {
    if (estado === 'PENDIENTE') return 'Pendiente';
    if (estado === 'ATENDIDO') return 'Atendido';
    return 'Descartado';
  }

  function tonoEstado(estado: Solicitud['estado']): 'aviso' | 'exito' | 'neutro' {
    if (estado === 'PENDIENTE') return 'aviso';
    if (estado === 'ATENDIDO') return 'exito';
    return 'neutro';
  }
</script>

<section class="tarjeta overflow-hidden">
  <div class="overflow-x-auto">
    <table class="w-full min-w-[640px] text-sm">
      <thead class="tabla-cabecera">
        <tr>
          <th>Producto solicitado</th>
          <th>Clientes</th>
          <th>Estado</th>
          <th>Actualizado</th>
          {#if acciones}
            <th class="text-right">Acciones</th>
          {/if}
        </tr>
      </thead>
      <tbody>
        {#if filas.length === 0}
          <tr>
            <td colspan={acciones ? 5 : 4} class="px-5 py-14 text-center">
              <p class="text-sm font-medium text-foreground">No hay solicitudes para mostrar.</p>
              <p class="mt-0.5 text-sm text-muted-foreground">
                Registra un producto solicitado o ajusta la búsqueda.
              </p>
            </td>
          </tr>
        {:else}
          {#each filas as solicitud (solicitud.id)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">
                {formatearTextoVisible(solicitud.nombre)}
              </td>
              <td class="tabla-celda">
                <span class="inline-flex min-w-8 items-center justify-center rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
                  {solicitud.cantidadClientes}
                </span>
              </td>
              <td class="tabla-celda">
                <EtiquetaEstado tono={tonoEstado(solicitud.estado)} punto>
                  {etiquetaEstado(solicitud.estado)}
                </EtiquetaEstado>
              </td>
              <td class="tabla-celda text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {formatearFecha(solicitud.updatedAt)}
              </td>
              {#if acciones}
                <td class="tabla-celda">
                  <div class="flex flex-wrap justify-end gap-1.5">
                    {@render acciones(solicitud)}
                  </div>
                </td>
              {/if}
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
</section>
