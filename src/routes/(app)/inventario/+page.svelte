<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import Boxes from 'lucide-svelte/icons/boxes'
  import ClipboardList from 'lucide-svelte/icons/clipboard-list'
  import PackageCheck from 'lucide-svelte/icons/package-check'
  import PackageX from 'lucide-svelte/icons/package-x'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte'
  import DataTable from '#lib/components/DataTable.svelte'
  import StatCard from '#lib/components/StatCard.svelte'
  import StockBadge from '#lib/components/StockBadge.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  const formatoNumero = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 })
  const formatoFechaHora = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  function formatearFechaHora(fecha: Date | string): string {
    return formatoFechaHora.format(new Date(fecha))
  }

  function textoCambio(cantidadAnterior: number, cantidadNueva: number): string {
    const diferencia = cantidadNueva - cantidadAnterior
    return diferencia > 0 ? `+${diferencia}` : `${diferencia}`
  }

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

  <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Resumen de inventario">
    <StatCard
      titulo="Presentaciones"
      valor={formatoNumero.format(data.totalPresentaciones)}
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
      titulo="Stock agotado"
      valor={formatoNumero.format(data.presentacionesAgotadas)}
      descripcion="Sin existencias disponibles"
      icono={PackageX}
      tono={data.presentacionesAgotadas > 0 ? 'peligro' : 'neutro'}
    />
    <StatCard
      titulo="Stock bajo"
      valor={formatoNumero.format(data.presentacionesBajoStock)}
      descripcion="Sobre cero y hasta el stock mínimo"
      icono={TriangleAlert}
      tono={data.presentacionesBajoStock > 0 ? 'aviso' : 'neutro'}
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
        <label class="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="soloAgotados"
            value="1"
            checked={data.soloAgotados}
            onchange={enviarAlCambiar}
            class="size-4 rounded border-input accent-primary"
          />
          Solo agotados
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

  <DataTable
    filas={data.ajustes}
    total={data.ajustes.length}
    titulo="Historial de ajustes"
    etiquetaVacio="No hay ajustes registrados."
    columnasEsqueleto={8}
  >
    {#snippet encabezado()}
      <th>Fecha y hora</th>
      <th>Producto</th>
      <th>Presentación</th>
      <th>Lote</th>
      <th>Tipo</th>
      <th>Cambio</th>
      <th>Antes → Después</th>
      <th>Motivo</th>
      <th>Usuario</th>
    {/snippet}

    {#snippet fila(ajuste)}
      {@const esAumento = ajuste.cantidadNueva > ajuste.cantidadAnterior}
      <td class="text-muted-foreground whitespace-nowrap">{formatearFechaHora(ajuste.createdAt)}</td>
      <td class="font-medium text-foreground">{formatearTextoVisible(ajuste.nombreProducto)}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(ajuste.nombreTipoPresentacion)}</td>
      <td>
        <a
          href="/inventario/{ajuste.loteId}"
          class="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {formatearTextoVisible(ajuste.numeroLote)}
        </a>
      </td>
      <td class="font-medium text-foreground">{esAumento ? 'Aumento' : 'Merma'}</td>
      <td class="font-semibold text-foreground tabular-nums">
        {textoCambio(ajuste.cantidadAnterior, ajuste.cantidadNueva)}
      </td>
      <td class="text-muted-foreground tabular-nums">
        {ajuste.cantidadAnterior} → {ajuste.cantidadNueva}
      </td>
      <td class="text-muted-foreground">{ajuste.motivo ?? '—'}</td>
      <td class="text-muted-foreground">{formatearTextoVisible(ajuste.nombreUsuario)}</td>
    {/snippet}
  </DataTable>
</div>
