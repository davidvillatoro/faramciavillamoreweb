<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js';
  import StatCard from '#lib/components/StatCard.svelte';
  import BarChart3 from 'lucide-svelte/icons/bar-chart-3';
  import Receipt from 'lucide-svelte/icons/receipt';
  import Wallet from 'lucide-svelte/icons/wallet';
  import BadgeDollarSign from 'lucide-svelte/icons/badge-dollar-sign';
  import Boxes from 'lucide-svelte/icons/boxes';
  import FileSpreadsheet from 'lucide-svelte/icons/file-spreadsheet';
  import Download from 'lucide-svelte/icons/download';
  import ArrowRight from 'lucide-svelte/icons/arrow-right';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  function moneda(valor: number): string {
    return new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ', maximumFractionDigits: 2 }).format(valor ?? 0);
  }
  function numero(valor: number): string {
    return new Intl.NumberFormat('es-GT', { maximumFractionDigits: 2 }).format(valor ?? 0);
  }

  function urlExportar(reporte: string, formato: 'csv' | 'xlsx'): string {
    const params = new URLSearchParams();
    params.set('reporte', reporte);
    params.set('formato', formato);
    const f = data.filtros;
    if (f.fechaInicio) params.set('fechaInicio', f.fechaInicio);
    if (f.fechaFin) params.set('fechaFin', f.fechaFin);
    if (f.rango) params.set('rango', f.rango);
    if (f.metodoPago) params.set('metodoPago', f.metodoPago);
    if (f.estado) params.set('estado', f.estado);
    if (f.usuarioId) params.set('usuarioId', f.usuarioId);
    if (f.clienteId) params.set('clienteId', f.clienteId);
    if (f.busqueda) params.set('busqueda', f.busqueda);
    return `/reportes/exportar?${params.toString()}`;
  }

  const rangos = [
    { value: '', label: 'Personalizado' },
    { value: 'hoy', label: 'Hoy' },
    { value: 'ayer', label: 'Ayer' },
    { value: 'ultimos_7_dias', label: 'Últimos 7 días' },
    { value: 'mes', label: 'Este mes' },
    { value: 'mes_anterior', label: 'Mes anterior' },
    { value: 'anio', label: 'Este año' },
  ];

  const accesos = [
    { href: '/reportes/ventas', titulo: 'Ventas', descripcion: 'Período, método, cliente y estado.' },
    { href: '/reportes/productos', titulo: 'Productos', descripcion: 'Más vendidos, menos vendidos, sin movimiento.' },
    { href: '/reportes/inventario', titulo: 'Inventario', descripcion: 'Stock, lotes, vencimientos y FEFO.' },
    { href: '/reportes/cierres', titulo: 'Cierres', descripcion: 'Cierre por día, usuario y método.' },
  ];
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    <div>
      <p class="text-xs font-semibold tracking-wide text-primary uppercase">Centro de reportes</p>
      <h1 class="titulo-pagina mt-1.5">Reportes operativos</h1>
      <p class="subtitulo-pagina mt-2">
        Consulta ventas, inventario y cierres con filtros por fecha y exportación. Los indicadores de ingresos se calculan sobre ventas completadas.
      </p>
    </div>
    {#if data.puedeExportar}
      <div class="flex flex-wrap gap-2">
        <a class="boton boton-secundario" href={urlExportar('ventas', 'csv')} data-sveltekit-reload>
          <Download size={16} strokeWidth={1.9} /> CSV ventas
        </a>
        <a class="boton boton-secundario" href={urlExportar('ventas', 'xlsx')} data-sveltekit-reload>
          <FileSpreadsheet size={16} strokeWidth={1.9} /> Excel ventas
        </a>
      </div>
    {/if}
  </section>

  <section class="tarjeta p-5">
    <div class="mb-4 flex items-baseline justify-between gap-3">
      <h2 class="seccion-titulo">Filtros</h2>
      <p class="text-xs text-muted-foreground">Aplican a todos los indicadores del panel.</p>
    </div>
    <form class="grid gap-4 md:grid-cols-2 xl:grid-cols-6" method="GET">
      <label class="block">
        <span class="campo-etiqueta">Rango</span>
        <select name="rango" class="campo">
          {#each rangos as rango}
            <option value={rango.value} selected={data.filtros.rango === rango.value}>{rango.label}</option>
          {/each}
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha inicio</span>
        <input type="date" name="fechaInicio" class="campo" value={data.filtros.fechaInicio} />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Fecha fin</span>
        <input type="date" name="fechaFin" class="campo" value={data.filtros.fechaFin} />
      </label>
      <label class="block">
        <span class="campo-etiqueta">Método de pago</span>
        <select name="metodoPago" class="campo">
          <option value="" selected={data.filtros.metodoPago === ''}>Todos</option>
          <option value="EFECTIVO" selected={data.filtros.metodoPago === 'EFECTIVO'}>Efectivo</option>
          <option value="TARJETA" selected={data.filtros.metodoPago === 'TARJETA'}>Tarjeta</option>
          <option value="TRANSFERENCIA" selected={data.filtros.metodoPago === 'TRANSFERENCIA'}>Transferencia</option>
          <option value="MIXTO" selected={data.filtros.metodoPago === 'MIXTO'}>Mixto</option>
          <option value="CREDITO" selected={data.filtros.metodoPago === 'CREDITO'}>Crédito</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Estado</span>
        <select name="estado" class="campo">
          <option value="" selected={data.filtros.estado === ''}>Todos</option>
          <option value="COMPLETADA" selected={data.filtros.estado === 'COMPLETADA'}>Completada</option>
          <option value="ANULADA" selected={data.filtros.estado === 'ANULADA'}>Anulada</option>
          <option value="PENDIENTE" selected={data.filtros.estado === 'PENDIENTE'}>Pendiente</option>
          <option value="FACTURADA" selected={data.filtros.estado === 'FACTURADA'}>Facturada</option>
        </select>
      </label>
      <label class="block">
        <span class="campo-etiqueta">Cliente</span>
        <select name="clienteId" class="campo">
          <option value="" selected={data.filtros.clienteId === ''}>Todos</option>
          {#each data.clientes as cliente (cliente.id)}
            <option value={cliente.id} selected={data.filtros.clienteId === cliente.id}>{formatearTextoVisible(cliente.nombre)}</option>
          {/each}
        </select>
      </label>

      <label class="block xl:col-span-2">
        <span class="campo-etiqueta">Usuario</span>
        <select name="usuarioId" class="campo" disabled={!data.puedeVerOtrosUsuarios}>
          {#if data.puedeVerOtrosUsuarios}
            <option value="" selected={data.filtros.usuarioId === ''}>Todos</option>
          {/if}
          {#each data.usuarios as usuario (usuario.id)}
            <option value={usuario.id} selected={data.filtros.usuarioId === usuario.id}>{formatearTextoVisible(usuario.nombre)}</option>
          {/each}
        </select>
      </label>
      <label class="block xl:col-span-2">
        <span class="campo-etiqueta">Búsqueda</span>
        <input type="search" name="busqueda" class="campo" placeholder="Cliente, NIT, usuario, producto…" value={data.filtros.busqueda} />
      </label>
      <div class="flex items-end gap-2 xl:col-span-2">
        <button type="submit" class="boton boton-primario">Aplicar filtros</button>
        <a href="/reportes" class="boton boton-secundario">Limpiar</a>
      </div>
    </form>
  </section>

  <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard titulo="Ventas completadas" valor={String(data.resumen.cantidadCompletadas)} descripcion="Ingresos válidos del período" icono={Receipt} />
    <StatCard titulo="Total vendido" valor={moneda(data.resumen.total)} descripcion="Solo ventas completadas" icono={BadgeDollarSign} />
    <StatCard titulo="Ticket promedio" valor={moneda(data.resumen.ticketPromedio)} descripcion="Promedio por venta completada" icono={Wallet} tono="neutro" />
    <StatCard titulo="Ventas anuladas" valor={String(data.resumen.cantidadAnuladas)} descripcion="No cuentan como ingreso" icono={BarChart3} tono="peligro" />
  </section>

  <section class="grid gap-4 lg:grid-cols-3">
    <article class="tarjeta p-5">
      <p class="text-[0.8125rem] font-medium text-muted-foreground">Subtotal (completadas)</p>
      <p class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">{moneda(data.resumen.subtotal)}</p>
    </article>
    <article class="tarjeta p-5">
      <p class="text-[0.8125rem] font-medium text-muted-foreground">Descuento</p>
      <p class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">{moneda(data.resumen.descuento)}</p>
    </article>
    <article class="tarjeta p-5">
      <p class="text-[0.8125rem] font-medium text-muted-foreground">Efectivo recibido / cambio</p>
      <p class="mt-2 text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">{moneda(data.resumen.efectivoRecibido)}</p>
      <p class="mt-1 text-xs text-muted-foreground">Cambio: {moneda(data.resumen.cambio)}</p>
    </article>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta p-5">
      <div>
        <h2 class="seccion-titulo">Accesos a reportes</h2>
        <p class="mt-1 text-sm text-muted-foreground">Detalle por área operativa.</p>
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        {#each accesos as acceso (acceso.href)}
          <a class="group rounded-xl border border-border bg-background/40 p-4 transition duration-150 hover:border-primary/35 hover:bg-accent/50" href={acceso.href}>
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold text-foreground">{acceso.titulo}</span>
              <ArrowRight size={16} class="text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground" />
            </div>
            <p class="mt-1 text-sm text-muted-foreground">{acceso.descripcion}</p>
          </a>
        {/each}
      </div>
    </article>

    <article class="tarjeta overflow-hidden">
      <div class="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 class="seccion-titulo">Ventas por método de pago</h2>
          <p class="mt-1 text-sm text-muted-foreground">MIXTO muestra desglose desde pagos.</p>
        </div>
        <Boxes size={18} class="shrink-0 text-muted-foreground" />
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[520px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Método</th>
              <th>Cantidad</th>
              <th>Total</th>
              <th>Desglose MIXTO</th>
            </tr>
          </thead>
          <tbody>
            {#if data.porMetodoPago.length === 0}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">No hay datos para los filtros seleccionados.</td></tr>
            {:else}
              {#each data.porMetodoPago as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda font-medium text-foreground">{fila.metodoPago}</td>
                  <td class="tabla-celda tabular-nums">{numero(fila.cantidadVentas)}</td>
                  <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                  <td class="tabla-celda text-muted-foreground">
                    {#if fila.desglosePagos.length === 0}
                      —
                    {:else}
                      {fila.desglosePagos.map((p) => `${p.metodoPago}: ${moneda(p.monto)}`).join(' · ')}
                    {/if}
                  </td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <section class="grid gap-4 xl:grid-cols-2">
    <article class="tarjeta overflow-hidden">
      <div class="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 class="seccion-titulo">Productos más vendidos</h2>
          <p class="mt-1 text-sm text-muted-foreground">Top por cantidad en el período.</p>
        </div>
        <a class="shrink-0 text-sm font-medium text-primary hover:underline" href="/reportes/productos">Ver reporte</a>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[480px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Producto</th>
              <th>Presentación</th>
              <th>Cantidad</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {#if data.masVendidos.length === 0}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">Sin ventas en el período.</td></tr>
            {:else}
              {#each data.masVendidos as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda font-medium text-foreground">{fila.producto}</td>
                  <td class="tabla-celda text-muted-foreground">{fila.presentacion}</td>
                  <td class="tabla-celda tabular-nums">{numero(fila.cantidad)}</td>
                  <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </article>

    <article class="tarjeta overflow-hidden">
      <div class="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 class="seccion-titulo">Ventas por día</h2>
          <p class="mt-1 text-sm text-muted-foreground">Tendencia del período seleccionado.</p>
        </div>
        <a class="shrink-0 text-sm font-medium text-primary hover:underline" href="/reportes/ventas">Ver detalle</a>
      </div>
      <div class="overflow-x-auto border-t border-border">
        <table class="w-full min-w-[420px] text-sm">
          <thead class="tabla-cabecera">
            <tr>
              <th>Día</th>
              <th>Ventas</th>
              <th>Total</th>
              <th>Ticket</th>
            </tr>
          </thead>
          <tbody>
            {#if data.porPeriodo.length === 0}
              <tr><td colspan="4" class="px-5 py-10 text-center text-sm text-muted-foreground">No hay datos para mostrar.</td></tr>
            {:else}
              {#each data.porPeriodo.slice(-10) as fila, indice (indice)}
                <tr class="fila-tabla border-b border-border last:border-b-0">
                  <td class="tabla-celda font-medium text-foreground tabular-nums">{fila.periodo}</td>
                  <td class="tabla-celda tabular-nums">{numero(fila.cantidadVentas)}</td>
                  <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                  <td class="tabla-celda tabular-nums">{moneda(fila.ticketPromedio)}</td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </article>
  </section>

  <section class="tarjeta overflow-hidden">
    <div class="flex items-center justify-between gap-3 px-5 py-4">
      <div>
        <h2 class="seccion-titulo">Cierre resumido</h2>
        <p class="mt-1 text-sm text-muted-foreground">Agrupado por día{data.puedeVerOtrosUsuarios ? ', usuario' : ''} y método de pago.</p>
      </div>
      <a class="shrink-0 text-sm font-medium text-primary hover:underline" href="/reportes/cierres">Ver cierres</a>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[640px] text-sm">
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
          {#if data.cierresDia.length === 0}
            <tr><td colspan={data.puedeVerOtrosUsuarios ? 6 : 5} class="px-5 py-10 text-center text-sm text-muted-foreground">No hay cierres para mostrar.</td></tr>
          {:else}
            {#each data.cierresDia.slice(0, 12) as fila, indice (indice)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda tabular-nums">{fila.dia}</td>
                {#if data.puedeVerOtrosUsuarios}<td class="tabla-celda">{fila.usuario ?? '—'}</td>{/if}
                <td class="tabla-celda">{fila.metodoPago}</td>
                <td class="tabla-celda tabular-nums">{numero(fila.cantidadVentas)}</td>
                <td class="tabla-celda font-medium text-foreground tabular-nums">{moneda(fila.total)}</td>
                <td class="tabla-celda text-muted-foreground tabular-nums">{moneda(fila.efectivoRecibido)} / {moneda(fila.cambio)}</td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
  </section>
</div>
