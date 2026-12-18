<script lang="ts">
  import ArrowLeft from 'lucide-svelte/icons/arrow-left';
  import ArrowRight from 'lucide-svelte/icons/arrow-right';
  import Eye from 'lucide-svelte/icons/eye';
  import ReceiptText from 'lucide-svelte/icons/receipt-text';
  import BuscadorEnVivo from '#lib/components/BuscadorEnVivo.svelte';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import { formatearTextoVisible } from '#lib/texto.js';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function formatoFecha(fecha: Date | string) {
    return new Date(fecha).toLocaleString('es-GT');
  }

  function formatoQuetzales(valor: number) {
    return `Q ${valor.toFixed(2)}`;
  }

  function tonoEstado(estado: string): 'neutro' | 'exito' | 'aviso' | 'teal' | 'peligro' {
    if (estado === 'ANULADA') return 'peligro';
    if (estado === 'COMPLETADA') return 'exito';
    if (estado === 'PENDIENTE') return 'aviso';
    return 'teal';
  }

  function etiquetaEstado(estado: string) {
    if (estado === 'ANULADA') return 'Anulada';
    if (estado === 'COMPLETADA') return 'Completada';
    if (estado === 'PENDIENTE') return 'Pendiente';
    if (estado === 'FACTURADA') return 'Facturada';
    return estado;
  }

  function etiquetaMetodo(metodo: string) {
    if (metodo === 'EFECTIVO') return 'Efectivo';
    if (metodo === 'TARJETA') return 'Tarjeta';
    if (metodo === 'TRANSFERENCIA') return 'Transferencia';
    if (metodo === 'MIXTO') return 'Mixto';
    if (metodo === 'CREDITO') return 'Crédito';
    return metodo;
  }

  function urlPagina(pagina: number) {
    const params = new URLSearchParams();
    const f = data.filtros;
    if (f.busqueda) params.set('q', f.busqueda);
    if (f.fechaInicio) params.set('fechaInicio', f.fechaInicio);
    if (f.fechaFin) params.set('fechaFin', f.fechaFin);
    if (f.numero) params.set('numero', f.numero);
    if (f.clienteId) params.set('clienteId', f.clienteId);
    if (f.usuarioId) params.set('usuarioId', f.usuarioId);
    if (f.metodoPago) params.set('metodoPago', f.metodoPago);
    if (f.estado) params.set('estado', f.estado);
    if (f.totalMin) params.set('totalMin', f.totalMin);
    if (f.totalMax) params.set('totalMax', f.totalMax);
    if (f.ordenarPor) params.set('ordenarPor', f.ordenarPor);
    if (f.direccion) params.set('direccion', f.direccion);
    params.set('pagina', String(pagina));
    return `/ventas?${params.toString()}`;
  }
</script>

<svelte:head>
  <title>Ventas | VillaMore</title>
</svelte:head>

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Ventas</h2>
      <p class="subtitulo-pagina mt-2">
        Consulta ventas, revisa detalles, reimprime recibos y gestiona anulaciones autorizadas.
      </p>
    </div>
    <div class="flex flex-wrap gap-3">
      <div class="tarjeta min-w-[140px] px-4 py-3">
        <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <ReceiptText size={13} strokeWidth={1.9} />
          Resultados
        </p>
        <p class="mt-1.5 text-xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">
          {data.total}
        </p>
      </div>
      <div class="tarjeta min-w-[170px] px-4 py-3">
        <p class="text-xs font-medium text-muted-foreground">Total vendido</p>
        <p class="mt-1.5 text-xl leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">
          {formatoQuetzales(data.sumaTotal)}
        </p>
      </div>
    </div>
  </section>

  {#if data.esAdmin}
    <section class="tarjeta p-5">
      <div class="mb-4 flex items-baseline justify-between gap-3">
        <h3 class="seccion-titulo">Filtros de búsqueda</h3>
        <p class="text-xs text-muted-foreground">Combina los filtros para acotar los resultados.</p>
      </div>
      <form method="GET" class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label class="grid gap-1.5 xl:col-span-2">
          <span class="campo-etiqueta">Búsqueda</span>
          <BuscadorEnVivo
            nombre="q"
            valor={data.filtros.busqueda}
            placeholder="Número, cliente, NIT/nombre receptor, producto o lote"
            etiqueta="Buscar venta"
          />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Número</span>
          <input
            name="numero"
            inputmode="numeric"
            value={data.filtros.numero}
            placeholder="Ej. 120"
            class="campo tabular-nums"
          />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Estado</span>
          <select name="estado" class="campo">
            <option value="">Todos</option>
            <option value="COMPLETADA" selected={data.filtros.estado === 'COMPLETADA'}>Completada</option>
            <option value="ANULADA" selected={data.filtros.estado === 'ANULADA'}>Anulada</option>
            <option value="PENDIENTE" selected={data.filtros.estado === 'PENDIENTE'}>Pendiente</option>
            <option value="FACTURADA" selected={data.filtros.estado === 'FACTURADA'}>Facturada</option>
          </select>
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Fecha inicio</span>
          <input type="date" name="fechaInicio" value={data.filtros.fechaInicio} class="campo" />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Fecha fin</span>
          <input type="date" name="fechaFin" value={data.filtros.fechaFin} class="campo" />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Cliente</span>
          <select name="clienteId" class="campo">
            <option value="">Todos</option>
            {#each data.clientes as cliente (cliente.id)}
              <option value={cliente.id} selected={data.filtros.clienteId === cliente.id}>
                {formatearTextoVisible(cliente.nombre)}
              </option>
            {/each}
          </select>
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Usuario</span>
          <select name="usuarioId" class="campo">
            <option value="">Todos</option>
            {#each data.usuarios as usuario (usuario.id)}
              <option value={usuario.id} selected={data.filtros.usuarioId === usuario.id}>
                {formatearTextoVisible(usuario.nombre)}
              </option>
            {/each}
          </select>
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Método de pago</span>
          <select name="metodoPago" class="campo">
            <option value="">Todos</option>
            <option value="EFECTIVO" selected={data.filtros.metodoPago === 'EFECTIVO'}>Efectivo</option>
            <option value="TARJETA" selected={data.filtros.metodoPago === 'TARJETA'}>Tarjeta</option>
            <option value="TRANSFERENCIA" selected={data.filtros.metodoPago === 'TRANSFERENCIA'}>
              Transferencia
            </option>
            <option value="MIXTO" selected={data.filtros.metodoPago === 'MIXTO'}>Mixto</option>
          </select>
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Total mínimo</span>
          <input
            name="totalMin"
            inputmode="decimal"
            value={data.filtros.totalMin}
            placeholder="0.00"
            class="campo tabular-nums"
          />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Total máximo</span>
          <input
            name="totalMax"
            inputmode="decimal"
            value={data.filtros.totalMax}
            placeholder="0.00"
            class="campo tabular-nums"
          />
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Ordenar por</span>
          <select name="ordenarPor" class="campo">
            <option value="fecha" selected={data.filtros.ordenarPor === 'fecha'}>Fecha</option>
            <option value="numero" selected={data.filtros.ordenarPor === 'numero'}>Número</option>
            <option value="total" selected={data.filtros.ordenarPor === 'total'}>Total</option>
          </select>
        </label>

        <label class="grid gap-1.5">
          <span class="campo-etiqueta">Dirección</span>
          <select name="direccion" class="campo">
            <option value="desc" selected={data.filtros.direccion === 'desc'}>Descendente</option>
            <option value="asc" selected={data.filtros.direccion === 'asc'}>Ascendente</option>
          </select>
        </label>

        <div class="flex items-end gap-2 md:col-span-2 xl:col-span-4">
          <button type="submit" class="boton boton-primario">Aplicar filtros</button>
          <a href="/ventas" class="boton boton-secundario">Limpiar</a>
        </div>
      </form>
    </section>
  {:else}
    <div class="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground shadow-[var(--shadow-card)]">
      Mostrando solo tus ventas del día de hoy.
    </div>
  {/if}

  <section class="tarjeta overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[980px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>No.</th>
            <th>Fecha</th>
            <th>Cliente / receptor</th>
            <th>Usuario</th>
            <th>Método</th>
            <th>Estado</th>
            <th class="text-right">Total</th>
            <th class="text-right">Acción</th>
          </tr>
        </thead>
        <tbody>
          {#if data.filas.length === 0}
            <tr>
              <td colspan="8" class="px-5 py-14 text-center">
                <div class="flex flex-col items-center gap-1.5">
                  <span class="mb-1 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <ReceiptText size={20} strokeWidth={1.8} />
                  </span>
                  <p class="text-sm font-medium text-foreground">No se encontraron ventas</p>
                  <p class="text-sm text-muted-foreground">
                    Prueba ajustando filtros o limpiando la búsqueda.
                  </p>
                </div>
              </td>
            </tr>
          {:else}
            {#each data.filas as venta (venta.id)}
              <tr class="fila-tabla border-b border-border last:border-b-0">
                <td class="tabla-celda font-semibold text-foreground tabular-nums">#{venta.numero}</td>
                <td class="tabla-celda text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatoFecha(venta.fecha)}
                </td>
                <td class="tabla-celda">
                  <p class="font-medium text-foreground">
                    {formatearTextoVisible(venta.cliente ?? venta.nombreReceptor ?? '') ||
                      'Consumidor final'}
                  </p>
                  <p class="mt-0.5 text-xs text-muted-foreground">NIT: {venta.nitReceptor ?? 'CF'}</p>
                </td>
                <td class="tabla-celda text-muted-foreground">{venta.usuario}</td>
                <td class="tabla-celda">
                  <span class="badge-base badge-neutro">{etiquetaMetodo(venta.metodoPago)}</span>
                </td>
                <td class="tabla-celda">
                  <EtiquetaEstado tono={tonoEstado(venta.estado)} punto>
                    {etiquetaEstado(venta.estado)}
                  </EtiquetaEstado>
                </td>
                <td class="tabla-celda text-right font-semibold text-foreground tabular-nums">
                  {formatoQuetzales(venta.total)}
                </td>
                <td class="tabla-celda text-right">
                  <a href={`/ventas/${venta.id}`} class="boton boton-secundario boton-sm">
                    <Eye size={14} strokeWidth={1.9} />
                    Ver detalle
                  </a>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>

    {#if data.totalPaginas > 1}
      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-sm">
        <p class="text-muted-foreground">
          Página <strong class="font-semibold text-foreground">{data.pagina}</strong> de
          <strong class="font-semibold text-foreground">{data.totalPaginas}</strong> ·
          {data.total} resultado(s)
        </p>
        <div class="flex items-center gap-2">
          <a
            href={urlPagina(Math.max(1, data.pagina - 1))}
            aria-disabled={data.pagina <= 1}
            class="boton boton-secundario boton-sm aria-disabled:pointer-events-none aria-disabled:opacity-45"
          >
            <ArrowLeft size={14} strokeWidth={1.9} />
            Anterior
          </a>
          <a
            href={urlPagina(Math.min(data.totalPaginas, data.pagina + 1))}
            aria-disabled={data.pagina >= data.totalPaginas}
            class="boton boton-secundario boton-sm aria-disabled:pointer-events-none aria-disabled:opacity-45"
          >
            Siguiente
            <ArrowRight size={14} strokeWidth={1.9} />
          </a>
        </div>
      </div>
    {/if}
  </section>
</div>
