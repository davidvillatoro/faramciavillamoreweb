<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js';
  import Download from 'lucide-svelte/icons/download';
  import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const f = $derived(data.filtros as any);
  const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0);
  const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0);
  function exportarUrl(formato: 'csv' | 'xlsx') {
    const p = new URLSearchParams(data.filtros as Record<string, string>);
    p.set('reporte', 'productos');
    p.set('formato', formato);
    return `/reportes/exportar?${p.toString()}`;
  }
  let top10 = $derived(data.masVendidos.slice(0, 10));
  let maxValor = $derived(Math.max(1, ...top10.map((item: any) => (f.ordenProductos === 'ingreso' ? item.total : item.cantidad))));
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <nav class="flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Migas de pan">
        <a href="/reportes" class="transition-colors hover:text-foreground">Reportes</a>
        <ChevronRight size={14} aria-hidden="true" />
        <span class="font-medium text-foreground">Productos</span>
      </nav>
      <h1 class="titulo-pagina mt-2">Reporte de productos</h1>
      <p class="subtitulo-pagina mt-2">Ventas por producto, presentación, categoría, laboratorio, lote y productos sin movimiento.</p>
    </div>
    {#if data.puedeExportar}
      <div class="flex flex-wrap gap-2">
        <a class="boton boton-secundario" href={exportarUrl('csv')} data-sveltekit-reload>
          <Download size={16} strokeWidth={1.9} /> Exportar CSV
        </a>
        <a class="boton boton-secundario" href={exportarUrl('xlsx')} data-sveltekit-reload>
          <FileSpreadsheet size={16} strokeWidth={1.9} /> Exportar Excel
        </a>
      </div>
    {/if}
  </section>

  <section class="tarjeta p-5">
    <form class="grid gap-4 md:grid-cols-6" method="GET">
      <label class="block">
        <span class="campo-etiqueta">Rango</span>
        <select name="rango" class="campo">
          <option value="" selected={!f.rango}>Personalizado</option>
          <option value="hoy" selected={f.rango === 'hoy'}>Hoy</option>
          <option value="ayer" selected={f.rango === 'ayer'}>Ayer</option>
          <option value="ultimos_7_dias" selected={f.rango === 'ultimos_7_dias'}>Últimos 7 días</option>
          <option value="mes" selected={f.rango === 'mes'}>Este mes</option>
          <option value="mes_anterior" selected={f.rango === 'mes_anterior'}>Mes anterior</option>
          <option value="anio" selected={f.rango === 'anio'}>Este año</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha inicio</span>
        <input type="date" name="fechaInicio" value={f.fechaInicio ?? ''} class="campo" />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha fin</span>
        <input type="date" name="fechaFin" value={f.fechaFin ?? ''} class="campo" />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Top</span>
        <select name="limite" class="campo">
          <option value="10" selected={(f.limite ?? '50') === '10'}>10</option>
          <option value="25" selected={(f.limite ?? '50') === '25'}>25</option>
          <option value="50" selected={(f.limite ?? '50') === '50'}>50</option>
          <option value="100" selected={(f.limite ?? '50') === '100'}>100</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Ordenar por</span>
        <select name="ordenProductos" class="campo">
          <option value="cantidad" selected={(f.ordenProductos ?? 'cantidad') === 'cantidad'}>Cantidad vendida</option>
          <option value="ingreso" selected={f.ordenProductos === 'ingreso'}>Ingreso generado</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Búsqueda</span>
        <input type="search" name="busqueda" value={f.busqueda ?? ''} placeholder="Producto, código, lote…" class="campo" />
      </label>
      <div class="flex items-end gap-2 md:col-span-6">
        <button type="submit" class="boton boton-primario">Aplicar</button>
        <a href="/reportes/productos" class="boton boton-secundario">Limpiar</a>
      </div>
    </form>
  </section>

  {#snippet tablaProductos(titulo: string, descripcion: string, filas: any[])}
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">{titulo}</h2>
        <p class="mt-1 text-sm text-muted-foreground">{descripcion}</p>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[720px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Presentación</th>
              <th>Cantidad</th>
              <th>Subtotal</th>
              <th>Descuento</th>
              <th>Total</th>
              <th>Ventas</th>
            </tr>
          </thead>
          <tbody>
            {#each filas as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
                <td class="tabla-celda text-muted-foreground">{fila.presentacion}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidad)}</td>
                <td class="tabla-celda tabular-nums">{moneda(fila.subtotal)}</td>
                <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.descuento)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.numeroVentas)}</td>
              </tr>
            {:else}
              <tr><td colspan="7" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  {/snippet}

  <section class="tarjeta p-5">
    <h2 class="seccion-titulo">Top 10 (gráfico)</h2>
    <p class="mt-1 text-sm text-muted-foreground">Barras proporcionales según {f.ordenProductos === 'ingreso' ? 'ingreso generado' : 'cantidad vendida'}.</p>
    <div class="mt-5 space-y-4">
      {#each top10 as fila, indice (indice)}
        {@const valor = data.filtros.ordenProductos === 'ingreso' ? fila.total : fila.cantidad}
        {@const ancho = maxValor > 0 ? Math.round((valor / maxValor) * 100) : 0}
        <div class="space-y-1.5">
          <div class="flex justify-between gap-3 text-sm">
            <span class="truncate font-medium text-foreground">{formatearTextoVisible(fila.producto)}</span>
            <span class="shrink-0 text-muted-foreground tabular-nums">{data.filtros.ordenProductos === 'ingreso' ? moneda(valor) : num(valor)}</span>
          </div>
          <div class="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style="width: {ancho}%"></div>
          </div>
        </div>
      {:else}
        <p class="text-sm text-muted-foreground">Sin datos para mostrar.</p>
      {/each}
    </div>
  </section>

  {@render tablaProductos('Productos más vendidos', f.ordenProductos === 'ingreso' ? 'Ordenados por ingreso generado.' : 'Ordenados por cantidad vendida.', data.masVendidos)}
  {@render tablaProductos('Productos menos vendidos', 'Productos con ventas en el período, ordenados de menor a mayor.', data.menosVendidos)}

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Ventas por categoría</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[420px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Categoría</th>
              <th>Cantidad</th>
              <th>Total</th>
              <th>Ventas</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porCategoria as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.nombre)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidad)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.numeroVentas)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Ventas por laboratorio</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[420px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Laboratorio</th>
              <th>Cantidad</th>
              <th>Total</th>
              <th>Ventas</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porLaboratorio as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.nombre)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidad)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.numeroVentas)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <article class="tarjeta p-5">
    <h2 class="seccion-titulo">Ventas por presentación / lote</h2>
    <p class="mt-1 text-sm text-muted-foreground">Detalle por presentación y por lote (lote no infla total de venta; se muestra total por ítems).</p>
    <div class="mt-5 grid gap-4 xl:grid-cols-2">
      <div class="overflow-hidden rounded-xl border border-border">
        <h3 class="border-b border-border bg-secondary/50 px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Por presentación</h3>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[420px] text-sm">
            <thead class="tabla-cabecera">
              <tr>
                <th>Producto</th>
                <th>Presentación</th>
                <th>Cantidad</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {#each data.porPresentacion.slice(0, 30) as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda py-2.5 text-foreground">{formatearTextoVisible(fila.producto)}</td>
                  <td class="tabla-celda py-2.5 text-muted-foreground">{fila.presentacion}</td>
                  <td class="tabla-celda py-2.5 tabular-nums">{num(fila.cantidad)}</td>
                  <td class="tabla-celda py-2.5 font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                </tr>
              {:else}
                <tr><td colspan="4" class="px-5 py-8 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
      <div class="overflow-hidden rounded-xl border border-border">
        <h3 class="border-b border-border bg-secondary/50 px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Por lote</h3>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[420px] text-sm">
            <thead class="tabla-cabecera">
              <tr>
                <th>Producto</th>
                <th>Lote</th>
                <th>Cantidad</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {#each data.porLote.slice(0, 30) as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda py-2.5 text-foreground">{formatearTextoVisible(fila.producto)}</td>
                  <td class="tabla-celda py-2.5 font-mono text-xs text-muted-foreground">{fila.numeroLote}</td>
                  <td class="tabla-celda py-2.5 tabular-nums">{num(fila.cantidad)}</td>
                  <td class="tabla-celda py-2.5 font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                </tr>
              {:else}
                <tr><td colspan="4" class="px-5 py-8 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </article>

  <article class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Productos sin movimiento</h2>
      <p class="mt-1 text-sm text-muted-foreground">Presentaciones activas sin ventas completadas en el período seleccionado.</p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[480px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>Producto</th>
            <th>Presentación</th>
            <th>Categoría</th>
          </tr>
        </thead>
        <tbody>
          {#each data.sinMovimiento.slice(0, 50) as fila, indice (indice)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
              <td class="tabla-celda text-muted-foreground">{fila.presentacion}</td>
              <td class="tabla-celda text-muted-foreground">{fila.categoria ?? '—'}</td>
            </tr>
          {:else}
            <tr><td colspan="3" class="px-5 py-10 text-center text-sm text-muted-foreground">Todos los productos tuvieron movimiento en el período.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </article>
</div>
