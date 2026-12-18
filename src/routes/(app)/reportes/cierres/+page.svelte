<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js';
  import Download from 'lucide-svelte/icons/download';
  import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const moneda = (v: number) => new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(v ?? 0);
  const num = (v: number) => new Intl.NumberFormat('es-GT').format(v ?? 0);
  function exportarUrl(formato: 'csv' | 'xlsx') {
    const p = new URLSearchParams(data.filtros);
    p.set('reporte', 'cierres');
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
        <span class="font-medium text-foreground">Cierres</span>
      </nav>
      <h1 class="titulo-pagina mt-2">Cierres de ventas</h1>
      <p class="subtitulo-pagina mt-2">Cierre por día, usuario y método de pago.</p>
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
      {#if data.puedeVerOtrosUsuarios}
        <label class="block">
          <span class="campo-etiqueta">Usuario</span>
          <select name="usuarioId" class="campo">
            <option value="" selected={!data.filtros.usuarioId}>Todos</option>
            {#each data.usuarios as u (u.id)}
              <option value={u.id} selected={data.filtros.usuarioId === u.id}>{formatearTextoVisible(u.nombre)}</option>
            {/each}
          </select>
        </label>
      {/if}
      <div class="flex items-end gap-2">
        <button type="submit" class="boton boton-primario">Aplicar</button>
        <a href="/reportes/cierres" class="boton boton-secundario">Limpiar</a>
      </div>
    </form>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Cierre por día</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Día</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Efectivo / cambio</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porDia as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground tabular-nums">{fila.dia}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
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
        <h2 class="seccion-titulo">Cierre por método de pago</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Método</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Efectivo / cambio</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porMetodo as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{fila.metodoPago}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  {#if data.puedeVerOtrosUsuarios}
    <article class="tarjeta overflow-hidden">
      <div class="px-5 py-4">
        <h2 class="seccion-titulo">Cierre por usuario</h2>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[460px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Usuario</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Efectivo / cambio</th>
            </tr>
          </thead>
          <tbody>
            {#each data.porUsuario as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.usuario ?? '—')}</td>
                <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </article>
  {/if}

  <article class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Cierre por día {data.puedeVerOtrosUsuarios ? '+ usuario ' : ''}+ método</h2>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[720px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>Día</th>
            {#if data.puedeVerOtrosUsuarios}<th>Usuario</th>{/if}
            <th>Método</th>
            <th>Ventas</th>
            <th>Total</th>
            <th>Efectivo / cambio</th>
          </tr>
        </thead>
        <tbody>
          {#each data.porDiaUsuarioMetodo as fila, indice (indice)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground tabular-nums">{fila.dia}</td>
              {#if data.puedeVerOtrosUsuarios}<td class="tabla-celda">{formatearTextoVisible(fila.usuario ?? '—')}</td>{/if}
              <td class="tabla-celda">{fila.metodoPago}</td>
              <td class="tabla-celda tabular-nums">{num(fila.cantidadVentas)}</td>
              <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
              <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
            </tr>
          {:else}
            <tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="px-5 py-10 text-center text-sm text-muted-foreground">Sin datos.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </article>
</div>
