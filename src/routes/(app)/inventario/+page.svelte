<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import Boxes from 'lucide-svelte/icons/boxes'
  import ClipboardList from 'lucide-svelte/icons/clipboard-list'
  import PackageCheck from 'lucide-svelte/icons/package-check'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import Buscador from '#lib/components/Buscador.svelte'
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

<div class="space-y-4">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">Inventario</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Existencias disponibles por producto y presentación.
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <a
        href="/inventario/lotes"
        class="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent"
      >
        <ClipboardList size={16} strokeWidth={1.8} />
        Lotes
      </a>
      <a
        href="/inventario/alertas"
        class="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent"
      >
        <TriangleAlert size={16} strokeWidth={1.8} />
        Alertas
      </a>
    </div>
  </div>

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
    />
  </section>

  <form method="GET">
    <DataTable
      filas={data.filas}
      total={data.filas.length}
      etiquetaVacio="No se encontraron existencias."
    >
      {#snippet barra()}
        <div class="w-full sm:w-64">
          <BuscadorEnVivo nombre="q" valor={terminoBusqueda} placeholder="Buscar producto…" etiqueta="Buscar" />
        </div>
        <select
          name="productoId"
          aria-label="Filtrar por producto"
          value={data.productoId ?? ''}
          onchange={enviarAlCambiar}
          class="rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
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
            class="size-4 rounded border-input accent-villamore-turquesa"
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
        <td class="font-medium">{formatearTextoVisible(fila.nombreProducto)}</td>
        <td class="text-muted-foreground">{formatearTextoVisible(fila.nombreTipoPresentacion)}</td>
        <td class="text-muted-foreground">{fila.codigoBarras ?? '—'}</td>
        <td>
          <StockBadge disponible={fila.disponible} stockMinimo={fila.stockMinimo} />
        </td>
        <td class="text-muted-foreground">{fila.totalLotes}</td>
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
