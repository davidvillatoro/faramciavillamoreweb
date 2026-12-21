<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js';
  import StatCard from '#lib/components/StatCard.svelte';
  import Boxes from 'lucide-svelte/icons/boxes';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign';
  import PackageX from 'lucide-svelte/icons/package-x';
  import Download from 'lucide-svelte/icons/download';
  import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const moneda = (v: number | null | undefined) => v === null || v === undefined ? 'Sin dato' : new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v);
  const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0);
  const fmtFecha = (v: string | Date) => new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium' }).format(new Date(v));
  function exportarUrl(formato: 'csv' | 'xlsx') {
    const p = new URLSearchParams(data.filtros);
    p.set('reporte', 'inventario');
    p.set('formato', formato);
    return `/reportes/exportar?${p.toString()}`;
  }
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <nav class="flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Migas de pan">
        <a href="/reportes" class="transition-colors hover:text-foreground">Reportes</a>
        <ChevronRight size={14} aria-hidden="true" />
        <span class="font-medium text-foreground">Inventario</span>
      </nav>
      <h1 class="titulo-pagina mt-2">Reporte de inventario</h1>
      <p class="subtitulo-pagina mt-2">Existencias, stock bajo y agotado, lotes, vencimientos, FEFO y valor de inventario.</p>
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
    <form class="grid gap-4 md:grid-cols-4" method="GET">
      <label class="block md:col-span-2">
        <span class="campo-etiqueta">Búsqueda</span>
        <input type="search" name="busqueda" value={data.filtros.busqueda ?? ''} placeholder="Producto, código, lote…" class="campo" />
      </label>
      <div class="flex items-end gap-2 md:col-span-2">
        <button type="submit" class="boton boton-primario">Aplicar</button>
        <a href="/reportes/inventario" class="boton boton-secundario">Limpiar</a>
      </div>
    </form>
  </section>

  <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard titulo="Presentaciones" valor={String(data.porPresentacion.filter((p) => !p.esServicio).length)} descripcion="Presentaciones no servicio" icono={Boxes} />
    <StatCard titulo="Stock bajo" valor={String(data.bajos.length)} descripcion="0 < disponible ≤ mínimo" icono={TriangleAlert} tono="aviso" />
    <StatCard titulo="Stock agotado" valor={String(data.ceros.length)} descripcion="Sin existencias disponibles" icono={PackageX} tono="peligro" />
    {#if data.puedeVerCostos && data.valor}
      <StatCard titulo="Valor en costo" valor={moneda(data.valor.valorCosto)} descripcion="Solo items con costo" icono={BadgeDollarSign} />
    {:else}
      <StatCard titulo="Lotes vencidos" valor={String(data.vencidos.length)} descripcion="Con cantidad disponible > 0" icono={TriangleAlert} tono="peligro" />
    {/if}
  </section>

  {#if data.puedeVerCostos && data.valor}
    <section class="tarjeta p-5">
      <h2 class="seccion-titulo">Valor de inventario</h2>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Costo: <span class="font-medium text-foreground tabular-nums">{moneda(data.valor.valorCosto)}</span>
        · Venta potencial: <span class="font-medium text-foreground tabular-nums">{moneda(data.valor.valorVentaPotencial)}</span>
        · Con costo: <span class="tabular-nums">{data.valor.productosConCosto}</span>
        · Sin costo: <span class="tabular-nums">{data.valor.productosSinCosto}</span>
      </p>
    </section>
  {/if}

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Stock bajo</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Presentación</th>
              <th>Disponible</th>
              <th>Mínimo</th>
            </tr>
          </thead>
          <tbody>
            {#each data.bajos.slice(0, 30) as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
                <td class="tabla-celda text-muted-foreground">{fila.presentacion}</td>
                <td class="tabla-celda"><span class="badge-base badge-aviso tabular-nums">{num(fila.disponible)}</span></td>
                <td class="tabla-celda tabular-nums">{num(fila.stockMinimo)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">No hay productos con stock bajo.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Lotes próximos a vencer</h2>
        <p class="mt-1 text-sm text-muted-foreground">Próximos 7 días / 30 días (con cantidad disponible).</p>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[480px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Lote</th>
              <th>Vence</th>
              <th>Disponible</th>
            </tr>
          </thead>
          <tbody>
            {#each data.proximos30.slice(0, 30) as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
                <td class="tabla-celda font-mono text-xs text-muted-foreground">{fila.numeroLote}</td>
                <td class="tabla-celda whitespace-nowrap">
                  <span class="text-foreground">{fmtFecha(fila.fechaVencimiento)}</span>
                  <span class="ml-1 text-xs text-warning-foreground tabular-nums">({fila.diasParaVencer} d)</span>
                </td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadDisponibleLote)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">No hay lotes próximos a vencer.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Lotes vencidos (con existencia)</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Lote</th>
              <th>Venció</th>
              <th>Disponible</th>
            </tr>
          </thead>
          <tbody>
            {#each data.vencidos.slice(0, 30) as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
                <td class="tabla-celda font-mono text-xs text-muted-foreground">{fila.numeroLote}</td>
                <td class="tabla-celda whitespace-nowrap text-destructive tabular-nums">{fmtFecha(fila.fechaVencimiento)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadDisponibleLote)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">No hay lotes vencidos con existencia.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Orden FEFO (sugerido)</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Lote</th>
              <th>Vence</th>
              <th>Disponible</th>
            </tr>
          </thead>
          <tbody>
            {#each data.fefo.slice(0, 30) as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
                <td class="tabla-celda font-mono text-xs text-muted-foreground">{fila.numeroLote}</td>
                <td class="tabla-celda whitespace-nowrap tabular-nums">{fmtFecha(fila.fechaVencimiento)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadDisponibleLote)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin lotes disponibles.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <article class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Existencias por presentación</h2>
      <p class="mt-1 text-sm text-muted-foreground">Incluye disponibles, mínimo y valor (si hay costo).</p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[640px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>Producto</th>
            <th>Presentación</th>
            <th>Disponible</th>
            <th>Mínimo</th>
            {#if data.puedeVerCostos}
              <th>Valor costo</th>
              <th>Valor venta</th>
            {/if}
          </tr>
        </thead>
        <tbody>
          {#each data.porPresentacion.filter((p) => !p.esServicio).slice(0, 60) as fila, indice (indice)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.producto)}</td>
              <td class="tabla-celda text-muted-foreground">{fila.presentacion}</td>
              <td class="tabla-celda tabular-nums">{num(fila.disponible)}</td>
              <td class="tabla-celda tabular-nums">{num(fila.stockMinimo)}</td>
              {#if data.puedeVerCostos}
                <td class="tabla-celda tabular-nums">{moneda(fila.valorCosto)}</td>
                <td class="tabla-celda tabular-nums">{moneda(fila.valorVentaPotencial)}</td>
              {/if}
            </tr>
          {:else}
            <tr><td colspan={data.puedeVerCostos ? 6 : 4} class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </article>
</div>
