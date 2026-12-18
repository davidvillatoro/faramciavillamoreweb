<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import Boxes from 'lucide-svelte/icons/boxes'
  import ClipboardList from 'lucide-svelte/icons/clipboard-list'
  import PackageCheck from 'lucide-svelte/icons/package-check'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import StatCard from '#lib/components/StatCard.svelte'
  import StockBadge from '#lib/components/StockBadge.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  const formatoNumero = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 })

  let terminoBusqueda = $state('')

  $effect(() => {
    terminoBusqueda = data.busqueda
  })

  function enviarAlCambiar(evento: Event): void {
    const formulario = (evento.currentTarget as HTMLInputElement | HTMLSelectElement)
      .form
    formulario?.requestSubmit()
  }
</script>

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Inventario</h2>
      <p class="subtitulo-pagina mt-2">Existencias disponibles por producto y presentación.</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <a href="/inventario/lotes" class="boton boton-secundario">
        <ClipboardList size={16} strokeWidth={1.9} />
        Lotes
      </a>
      <a href="/inventario/alertas" class="boton boton-secundario">
        <TriangleAlert size={16} strokeWidth={1.9} />
        Vencimientos y stock
      </a>
    </div>
  </section>

  <section class="grid gap-4 md:grid-cols-3" aria-label="Resumen de inventario">
    <StatCard
      titulo="Presentaciones"
      valor={formatoNumero.format(data.filas.length)}
      descripcion="Presentaciones con existencias calculadas"
      icono={Boxes}
    />
    <StatCard
      titulo="Unidades disponibles"
      valor={formatoNumero.format(data.totalUnidades)}
      descripcion="Suma del inventario disponible"
      icono={PackageCheck}
    />
    <StatCard
      titulo="Bajo mínimo"
      valor={formatoNumero.format(data.presentacionesBajoStock)}
      descripcion="Presentaciones por debajo de su stock mínimo"
      icono={TriangleAlert}
      tono={data.presentacionesBajoStock > 0 ? 'peligro' : 'neutro'}
    />
  </section>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.filas.length}
      etiquetaVacio="No se encontraron existencias."
      columnasEsqueleto={5}
      filasEsqueleto={6}
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar producto…" etiqueta="Buscar producto" />
        </div>
        <select
          name="productoId"
          aria-label="Filtrar por producto"
          value={data.productoId ?? ''}
          onchange={enviarAlCambiar}
          class="campo w-auto"
        >
          <option value="">Todos los productos</option>
          {#each data.productos as producto (producto.id)}
            <option value={producto.id}>{formatearTextoVisible(producto.nombre)}</option>
          {/each}
        </select>
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="soloBajoStock"
            value="1"
            checked={data.soloBajoStock}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Solo bajo mínimo
        </label>
      {/snippet}

      {#snippet encabezado()}
        <th>Producto</th>
        <th>Presentación</th>
        <th>Código de barras</th>
        <th>Disponible</th>
        <th>Lotes</th>
      {/snippet}

      {#snippet fila(fila)}
        <td class="font-medium text-foreground">{formatearTextoVisible(fila.nombreProducto)}</td>
        <td class="text-muted-foreground">{formatearTextoVisible(fila.nombreTipoPresentacion)}</td>
        <td class="font-mono text-xs text-muted-foreground">{fila.codigoBarras ?? '—'}</td>
        <td>
          <StockBadge disponible={fila.disponible} stockMinimo={fila.stockMinimo} />
        </td>
        <td class="text-muted-foreground tabular-nums">{fila.totalLotes}</td>
      {/snippet}

      {#snippet vacio()}
        <div class="flex flex-col items-center gap-2 py-8 text-center">
          <p class="text-sm font-medium text-foreground">No se encontraron existencias.</p>
          <p class="text-xs text-muted-foreground">
            Ajusta la búsqueda o registra una entrada de inventario.
          </p>
        </div>
      {/snippet}
    </DataTable>
  </form>
</div>
