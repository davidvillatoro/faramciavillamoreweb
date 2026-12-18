<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js';
  import StatCard from '#lib/components/StatCard.svelte';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import Receipt from 'lucide-svelte/icons/receipt';
  import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign';
  import Wallet from 'lucide-svelte/icons/wallet';
  import Ban from 'lucide-svelte/icons/ban';
  import Download from 'lucide-svelte/icons/download';
  import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0);
  const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0);
  const fmtFecha = (v: string | Date) => new Intl.DateTimeFormat('es-GT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(v));

  function exportarUrl(formato: 'csv' | 'xlsx') {
    const p = new URLSearchParams(data.filtros);
    p.set('reporte', 'ventas');
    p.set('formato', formato);
    return `/reportes/exportar?${p.toString()}`;
  }

  function tonoEstado(estado: string): 'neutro' | 'exito' | 'aviso' | 'peligro' | 'teal' {
    if (estado === 'ANULADA') return 'peligro';
    if (estado === 'COMPLETADA') return 'exito';
    if (estado === 'PENDIENTE') return 'aviso';
    return 'teal';
  }

  function etiquetaEstado(estado: string): string {
    if (estado === 'ANULADA') return 'Anulada';
    if (estado === 'COMPLETADA') return 'Completada';
    if (estado === 'PENDIENTE') return 'Pendiente';
    if (estado === 'FACTURADA') return 'Facturada';
    return estado;
  }

  function etiquetaMetodo(metodo: string): string {
    if (metodo === 'EFECTIVO') return 'Efectivo';
    if (metodo === 'TARJETA') return 'Tarjeta';
    if (metodo === 'TRANSFERENCIA') return 'Transferencia';
    if (metodo === 'MIXTO') return 'Mixto';
    if (metodo === 'CREDITO') return 'Crédito';
    return metodo;
  }
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <nav class="flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Migas de pan">
        <a href="/reportes" class="transition-colors hover:text-foreground">Reportes</a>
        <ChevronRight size={14} aria-hidden="true" />
        <span class="font-medium text-foreground">Ventas</span>
      </nav>
      <h1 class="titulo-pagina mt-2">Reporte de ventas</h1>
      <p class="subtitulo-pagina mt-2">Resumen, período, método de pago, usuario, cliente y anuladas.</p>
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
    <form class="grid gap-4 md:grid-cols-5" method="GET">
      <label class="block">
        <span class="campo-etiqueta">Rango</span>
        <select name="rango" class="campo">
          <option value="" selected={!data.filtros.rango}>Personalizado</option>
          <option value="hoy" selected={data.filtros.rango === 'hoy'}>Hoy</option>
          <option value="ayer" selected={data.filtros.rango === 'ayer'}>Ayer</option>
          <option value="ultimos_7_dias" selected={data.filtros.rango === 'ultimos_7_dias'}>Últimos 7 días</option>
          <option value="mes" selected={data.filtros.rango === 'mes'}>Este mes</option>
          <option value="mes_anterior" selected={data.filtros.rango === 'mes_anterior'}>Mes anterior</option>
          <option value="anio" selected={data.filtros.rango === 'anio'}>Este año</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha inicio</span>
        <input type="date" name="fechaInicio" value={data.filtros.fechaInicio ?? ''} class="campo" />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha fin</span>
        <input type="date" name="fechaFin" value={data.filtros.fechaFin ?? ''} class="campo" />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Método</span>
        <select name="metodoPago" class="campo">
          <option value="" selected={!data.filtros.metodoPago}>Todos</option>
          <option value="EFECTIVO" selected={data.filtros.metodoPago === 'EFECTIVO'}>Efectivo</option>
          <option value="TARJETA" selected={data.filtros.metodoPago === 'TARJETA'}>Tarjeta</option>
          <option value="TRANSFERENCIA" selected={data.filtros.metodoPago === 'TRANSFERENCIA'}>Transferencia</option>
          <option value="MIXTO" selected={data.filtros.metodoPago === 'MIXTO'}>Mixto</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Estado</span>
        <select name="estado" class="campo">
          <option value="" selected={!data.filtros.estado}>Todos</option>
          <option value="COMPLETADA" selected={data.filtros.estado === 'COMPLETADA'}>Completada</option>
          <option value="ANULADA" selected={data.filtros.estado === 'ANULADA'}>Anulada</option>
          <option value="PENDIENTE" selected={data.filtros.estado === 'PENDIENTE'}>Pendiente</option>
          <option value="FACTURADA" selected={data.filtros.estado === 'FACTURADA'}>Facturada</option>
        </select>
      </label>
      <div class="flex items-end gap-2 md:col-span-5">
        <button type="submit" class="boton boton-primario">Aplicar</button>
        <a href="/reportes/ventas" class="boton boton-secundario">Limpiar</a>
      </div>
    </form>
  </section>

  <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard titulo="Ventas completadas" valor={String(data.resumen.cantidadCompletadas)} descripcion="Conteo de ventas válidas" icono={Receipt} />
    <StatCard titulo="Total vendido" valor={moneda(data.resumen.total)} descripcion="Ingresos completados" icono={BadgeDollarSign} />
    <StatCard titulo="Ticket promedio" valor={moneda(data.resumen.ticketPromedio)} descripcion="Total / ventas completadas" icono={Wallet} tono="neutro" />
    <StatCard titulo="Anuladas" valor={String(data.resumen.cantidadAnuladas)} descripcion="No cuentan como ingreso" icono={Ban} tono="peligro" />
  </section>

  <section class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Detalle de ventas</h2>
      <p class="mt-1 text-sm text-muted-foreground">Mostrando {data.ventas.filas.length} de {data.ventas.total} registros.</p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[720px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>No.</th>
            <th>Fecha</th>
            <th>Cliente</th>
            {#if data.puedeVerOtrosUsuarios}<th>Usuario</th>{/if}
            <th>Método</th>
            <th>Estado</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {#if data.ventas.filas.length === 0}
            <tr><td colspan={data.puedeVerOtrosUsuarios ? 7 : 6} class="px-5 py-12 text-center text-sm text-muted-foreground">No hay ventas para los filtros.</td></tr>
          {:else}
            {#each data.ventas.filas as v, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-mono text-xs text-muted-foreground">#{v.numero}</td>
                <td class="tabla-celda text-xs whitespace-nowrap text-muted-foreground tabular-nums">{fmtFecha(v.fecha)}</td>
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(v.cliente ?? v.nitReceptor ?? 'CF')}</td>
                {#if data.puedeVerOtrosUsuarios}<td class="tabla-celda">{v.usuario}</td>{/if}
                <td class="tabla-celda text-muted-foreground">{etiquetaMetodo(v.metodoPago)}</td>
                <td class="tabla-celda">
                  <EtiquetaEstado tono={tonoEstado(v.estado)} punto>{etiquetaEstado(v.estado)}</EtiquetaEstado>
                </td>
                <td class="tabla-celda text-right font-semibold text-foreground tabular-nums">{moneda(v.total)}</td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Por método de pago</h2>
        <p class="mt-1 text-sm text-muted-foreground">MIXTO desglosa pagos reales.</p>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[480px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Método</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Desglose MIXTO</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porMetodo as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{etiquetaMetodo(fila.metodoPago)}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda text-muted-foreground">{fila.desglosePagos.length ? fila.desglosePagos.map((p) => `${p.metodoPago}: ${moneda(p.monto)}`).join(' · ') : '—'}</td>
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
        <h2 class="seccion-titulo">Por período (día)</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[420px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Período</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Ticket</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porDia as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground tabular-nums">{fila.periodo}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda tabular-nums">{moneda(fila.ticketPromedio)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Por cliente / NIT</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[420px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Cliente</th>
              <th>NIT</th>
              <th>Ventas</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porCliente as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.cliente)}</td>
                <td class="tabla-celda text-muted-foreground">{fila.nitReceptor ?? '—'}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda text-right font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
    {#if data.puedeVerOtrosUsuarios}
      <article class="tarjeta overflow-hidden">
        <div class="px-5 py-4">
          <h2 class="seccion-titulo">Por usuario</h2>
        </div>
        <div class="overflow-x-auto border-t border-border">
          <table class="w-full min-w-[420px] text-sm">
            <thead class="tabla-cabecera">
              <tr>
                <th>Usuario</th>
                <th>Ventas</th>
                <th>Total</th>
                <th>Ticket</th>
              </tr>
            </thead>
            <tbody>
              {#each data.porUsuario as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.usuario)}</td>
                  <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                  <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                  <td class="tabla-celda tabular-nums">{moneda(fila.ticketPromedio)}</td>
                </tr>
              {:else}
                <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </article>
    {/if}
  </section>

  <section class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Ventas anuladas</h2>
      <p class="mt-1 text-sm text-muted-foreground">Las anuladas no cuentan como ingreso.</p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[640px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>No.</th>
            <th>Fecha</th>
            <th>Cliente</th>
            {#if data.puedeVerOtrosUsuarios}<th>Usuario</th>{/if}
            <th>Método</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {#each data.anuladas as v, indice (indice)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-mono text-xs text-muted-foreground">#{v.numero}</td>
              <td class="tabla-celda text-xs whitespace-nowrap text-muted-foreground tabular-nums">{fmtFecha(v.fecha)}</td>
              <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(v.cliente ?? 'CF')}</td>
              {#if data.puedeVerOtrosUsuarios}<td class="tabla-celda">{v.usuario}</td>{/if}
              <td class="tabla-celda text-muted-foreground">{etiquetaMetodo(v.metodoPago)}</td>
              <td class="tabla-celda text-right font-medium text-destructive tabular-nums">{moneda(v.total)}</td>
            </tr>
          {:else}
            <tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="px-5 py-10 text-center text-sm text-muted-foreground">Sin ventas anuladas en el período.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
</div>
