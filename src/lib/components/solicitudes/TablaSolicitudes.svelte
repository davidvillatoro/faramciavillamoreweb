<script lang="ts">
  import type { Snippet } from 'svelte'
  import { formatearTextoVisible } from '#lib/texto.js'

  type Solicitud = {
    id: string
    nombre: string
    cantidadClientes: number
    estado: 'PENDIENTE' | 'ATENDIDO' | 'DESCARTADO'
    createdAt: Date | string
    updatedAt: Date | string
  }

  let {
    filas,
    acciones,
  }: {
    filas: Solicitud[]
    acciones?: Snippet<[Solicitud]>
  } = $props()

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  function etiquetaEstado(estado: Solicitud['estado']): string {
    if (estado === 'PENDIENTE') return 'Pendiente'
    if (estado === 'ATENDIDO') return 'Atendido'
    return 'Descartado'
  }

  function claseEstado(estado: Solicitud['estado']): string {
    if (estado === 'PENDIENTE') return 'bg-amber-100 text-amber-800 border-amber-200'
    if (estado === 'ATENDIDO') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    return 'bg-slate-100 text-slate-700 border-slate-200'
  }
</script>

<div class="overflow-x-auto rounded-xl border bg-card">
  <table class="min-w-full divide-y divide-border text-sm">
    <thead class="bg-muted/40 text-left text-muted-foreground">
      <tr>
        <th class="px-4 py-3 font-semibold">Producto solicitado</th>
        <th class="px-4 py-3 font-semibold">Clientes</th>
        <th class="px-4 py-3 font-semibold">Estado</th>
        <th class="px-4 py-3 font-semibold">Actualizado</th>
        {#if acciones}
          <th class="px-4 py-3 text-right font-semibold">Acciones</th>
        {/if}
      </tr>
    </thead>
    <tbody class="divide-y divide-border">
      {#if filas.length === 0}
        <tr>
          <td colspan={acciones ? 5 : 4} class="px-4 py-10 text-center text-sm text-muted-foreground">
            No hay solicitudes para mostrar.
          </td>
        </tr>
      {:else}
        {#each filas as solicitud (solicitud.id)}
          <tr class="hover:bg-muted/20">
            <td class="px-4 py-3 font-medium text-foreground">{formatearTextoVisible(solicitud.nombre)}</td>
            <td class="px-4 py-3">
              <span class="inline-flex min-w-8 items-center justify-center rounded-full bg-villamore-azul/10 px-2 py-0.5 text-xs font-semibold text-villamore-azul">
                {solicitud.cantidadClientes}
              </span>
            </td>
            <td class="px-4 py-3">
              <span class={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${claseEstado(solicitud.estado)}`}>
                {etiquetaEstado(solicitud.estado)}
              </span>
            </td>
            <td class="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatearFecha(solicitud.updatedAt)}</td>
            {#if acciones}
              <td class="px-4 py-3">
                <div class="flex justify-end gap-2">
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
