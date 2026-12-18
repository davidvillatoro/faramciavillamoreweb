<script lang="ts">
  import { enhance } from '$app/forms';
  import ArrowLeft from 'lucide-svelte/icons/arrow-left';
  import Ban from 'lucide-svelte/icons/ban';
  import Printer from 'lucide-svelte/icons/printer';
  import ShieldAlert from 'lucide-svelte/icons/shield-alert';
  import ConfirmarModal from '#lib/components/ConfirmarModal.svelte';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import { formatearTextoVisible } from '#lib/texto.js';
  import type { ActionData, PageData } from './$types';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  const venta = $derived(data.recibo.venta);
  const anulada = $derived(venta.estado === 'ANULADA');
  let confirmarAnulacion = $state(false);
  let enviandoAnulacion = $state(false);

  function formatoFecha(fecha: Date | string | undefined) {
    if (!fecha) return '—';
    return new Date(fecha).toLocaleString('es-GT');
  }

  function quetzales(valor: number | undefined) {
    if (typeof valor !== 'number') return '—';
    return `Q ${valor.toFixed(2)}`;
  }

  function etiquetaMetodo(metodo: string) {
    const mapa: Record<string, string> = {
      EFECTIVO: 'Efectivo',
      TARJETA: 'Tarjeta',
      TRANSFERENCIA: 'Transferencia',
      MIXTO: 'Mixto',
      CREDITO: 'Crédito',
    };
    return mapa[metodo] ?? metodo;
  }

  function etiquetaEstado(estado: string) {
    const mapa: Record<string, string> = {
      COMPLETADA: 'Completada',
      ANULADA: 'Anulada',
      PENDIENTE: 'Pendiente',
      FACTURADA: 'Facturada',
    };
    return mapa[estado] ?? estado;
  }
</script>

<svelte:head>
  <title>Venta #{venta.numero} | VillaMore</title>
</svelte:head>

<div class="space-y-6">
  <section class="flex flex-wrap items-start justify-between gap-4">
    <div class="space-y-3">
      <a
        href="/ventas"
        class="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-140 hover:text-foreground"
      >
        <ArrowLeft size={15} strokeWidth={1.9} />
        Volver a ventas
      </a>
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="titulo-pagina">Venta #{venta.numero}</h2>
          <EtiquetaEstado tono={anulada ? 'peligro' : 'exito'} punto>
            {etiquetaEstado(venta.estado)}
          </EtiquetaEstado>
        </div>
        <p class="subtitulo-pagina mt-2">Registrada el {formatoFecha(venta.fecha)}</p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <a href={`/ventas/${venta.id}/recibo`} class="boton boton-secundario">
        <Printer size={16} strokeWidth={1.9} />
        Ver recibo
      </a>
      {#if data.puedeAnular && !anulada}
        <button type="button" onclick={() => (confirmarAnulacion = true)} class="boton boton-peligro-suave">
          <Ban size={16} strokeWidth={1.9} />
          Anular venta
        </button>
      {/if}
    </div>
  </section>

  {#if form?.exito}
    <div
      class="rounded-xl border border-success/30 bg-[color-mix(in_srgb,var(--success)_10%,var(--card))] px-4 py-3 text-sm text-success-text"
      role="status"
    >
      {form.exito}
    </div>
  {/if}

  {#if form?.error}
    <div
      class="rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 text-sm text-destructive"
      role="alert"
    >
      {form.error}
    </div>
  {/if}

  {#if anulada}
    <div class="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive-soft p-4 text-destructive">
      <ShieldAlert size={18} strokeWidth={1.9} class="mt-0.5 shrink-0" />
      <div>
        <p class="text-sm font-semibold">Esta venta está anulada</p>
        <p class="mt-0.5 text-sm leading-5 opacity-90">
          El recibo se conserva para consulta y el inventario fue repuesto por el proceso de
          anulación.
        </p>
      </div>
    </div>
  {/if}

  <div class="grid gap-4 lg:grid-cols-3">
    <section class="tarjeta p-5 lg:col-span-2">
      <h3 class="seccion-titulo">Información general</h3>
      <dl class="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Número</dt>
          <dd class="mt-1 text-sm font-medium text-foreground tabular-nums">#{venta.numero}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Fecha</dt>
          <dd class="mt-1 text-sm font-medium text-foreground tabular-nums">{formatoFecha(venta.fecha)}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Usuario</dt>
          <dd class="mt-1 text-sm font-medium text-foreground">{venta.usuario ?? '—'}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Cliente</dt>
          <dd class="mt-1 text-sm font-medium text-foreground">
            {formatearTextoVisible(venta.cliente) || 'Consumidor final'}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Método de pago</dt>
          <dd class="mt-1 text-sm font-medium text-foreground">{etiquetaMetodo(venta.metodoPago)}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Estado</dt>
          <dd class="mt-1 text-sm font-medium text-foreground">{etiquetaEstado(venta.estado)}</dd>
        </div>
      </dl>
    </section>

    <section class="tarjeta p-5">
      <h3 class="seccion-titulo">Totales</h3>
      <div class="mt-4 space-y-2.5 text-sm">
        <div class="flex justify-between text-muted-foreground">
          <span>Subtotal</span><span class="tabular-nums">{quetzales(venta.subtotal)}</span>
        </div>
        <div class="flex justify-between text-muted-foreground">
          <span>Descuento</span><span class="tabular-nums">{quetzales(venta.descuento)}</span>
        </div>
        <div class="flex justify-between text-muted-foreground">
          <span>Impuesto</span><span class="tabular-nums">{quetzales(venta.impuesto)}</span>
        </div>
        <div class="flex items-baseline justify-between border-t border-border pt-3">
          <span class="font-medium text-foreground">Total</span>
          <span class="text-xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">
            {quetzales(venta.total)}
          </span>
        </div>
        <div class="flex justify-between text-muted-foreground">
          <span>Efectivo recibido</span><span class="tabular-nums">{quetzales(venta.efectivoRecibido)}</span>
        </div>
        <div class="flex justify-between text-muted-foreground">
          <span>Cambio</span><span class="tabular-nums">{quetzales(venta.cambio)}</span>
        </div>
      </div>
    </section>
  </div>

  <div class="grid gap-4 lg:grid-cols-2">
    <section class="tarjeta p-5">
      <h3 class="seccion-titulo">Receptor</h3>
      <dl class="mt-4 space-y-3 text-sm">
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Nombre receptor</dt>
          <dd class="mt-0.5 font-medium text-foreground">
            {formatearTextoVisible(venta.nombreReceptor ?? venta.cliente ?? '') || 'Consumidor final'}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">NIT receptor</dt>
          <dd class="mt-0.5 font-medium text-foreground">{venta.nitReceptor ?? 'CF'}</dd>
        </div>
        <div>
          <dt class="text-xs font-medium text-muted-foreground">Dirección receptor</dt>
          <dd class="mt-0.5 font-medium text-foreground">{venta.direccionReceptor ?? '—'}</dd>
        </div>
      </dl>
    </section>

    <section class="tarjeta p-5">
      <h3 class="seccion-titulo">FEL</h3>
      {#if venta.felUuid || venta.felNumeroAutorizacion || venta.felFechaCertificacion || venta.felEstado}
        <dl class="mt-4 space-y-3 text-sm">
          <div>
            <dt class="text-xs font-medium text-muted-foreground">UUID</dt>
            <dd class="mt-0.5 font-mono text-xs break-all text-foreground">{venta.felUuid ?? '—'}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-muted-foreground">Número de autorización</dt>
            <dd class="mt-0.5 font-mono text-xs break-all text-foreground">
              {venta.felNumeroAutorizacion ?? '—'}
            </dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-muted-foreground">Fecha de certificación</dt>
            <dd class="mt-0.5 font-medium text-foreground">{formatoFecha(venta.felFechaCertificacion)}</dd>
          </div>
          <div>
            <dt class="text-xs font-medium text-muted-foreground">Estado FEL</dt>
            <dd class="mt-0.5 font-medium text-foreground">{venta.felEstado ?? '—'}</dd>
          </div>
        </dl>
      {:else}
        <p class="mt-4 text-sm text-muted-foreground">Sin datos FEL registrados para esta venta.</p>
      {/if}
    </section>
  </div>

  <section class="tarjeta overflow-hidden">
    <div class="border-b border-border px-5 py-4">
      <h3 class="seccion-titulo">Ítems de la venta</h3>
      <p class="mt-1 text-sm text-muted-foreground">Se muestra una línea por registro de venta.</p>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[980px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th>Producto</th>
            <th>Presentación</th>
            <th>Cant.</th>
            <th>Precio unit.</th>
            <th>Descuento</th>
            <th>Subtotal</th>
            <th>Lote</th>
            <th>Cant. unidades</th>
          </tr>
        </thead>
        <tbody>
          {#each data.recibo.items as item (item.id)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">
                {formatearTextoVisible(item.producto)}
              </td>
              <td class="tabla-celda text-muted-foreground">
                {item.presentacion ?? '—'}
                {#if item.unidad}<span class="text-xs">({item.unidad})</span>{/if}
              </td>
              <td class="tabla-celda tabular-nums">{item.cantidad}</td>
              <td class="tabla-celda tabular-nums">{quetzales(item.precioUnit)}</td>
              <td class="tabla-celda tabular-nums">{quetzales(item.descuento)}</td>
              <td class="tabla-celda font-semibold text-foreground tabular-nums">
                {quetzales(item.subtotal)}
              </td>
              <td class="tabla-celda text-xs text-muted-foreground">
                {#if item.numeroLote}
                  <div class="font-mono">{item.numeroLote}</div>
                  {#if item.loteId}<div class="mt-0.5 font-mono text-[0.6875rem] opacity-70">{item.loteId}</div>{/if}
                {:else if item.loteId}
                  <div class="font-mono">{item.loteId}</div>
                {:else}
                  —
                {/if}
              </td>
              <td class="tabla-celda tabular-nums">{item.cantidadUnidades ?? '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="tarjeta p-5">
    <h3 class="seccion-titulo">Pagos</h3>
    {#if data.recibo.pagos.length === 0}
      <p class="mt-3 text-sm text-muted-foreground">No hay pagos registrados para esta venta.</p>
    {:else}
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        {#each data.recibo.pagos as pago (pago.id)}
          <div class="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm">
            <span class="font-medium text-foreground">{etiquetaMetodo(pago.metodoPago)}</span>
            <span class="font-semibold text-foreground tabular-nums">{quetzales(pago.monto)}</span>
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>

<form
  method="POST"
  action="?/anular"
  use:enhance={() => {
    enviandoAnulacion = true;
    return async ({ update }) => {
      await update();
      enviandoAnulacion = false;
      confirmarAnulacion = false;
    };
  }}
>
  <ConfirmarModal
    bind:abrir={confirmarAnulacion}
    titulo={`Anular venta #${venta.numero}`}
    mensaje="Esta acción marcará la venta como anulada y repondrá el inventario de los ítems con lote. No se puede deshacer."
    textoConfirmar="Sí, anular venta"
    peligroso
    confirmando={enviandoAnulacion}
    tipoBotonConfirmar="submit"
  />
</form>
