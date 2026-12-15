<script lang="ts">
  import ArrowLeft from 'lucide-svelte/icons/arrow-left'
  import ReceiptText from 'lucide-svelte/icons/receipt-text'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()

  const fecha = $derived(new Date(data.venta.fecha).toLocaleString('es-GT'))
</script>

<svelte:head>
  <title>Recibo venta #{data.venta.numero} | Farmacia Villamore</title>
</svelte:head>

<div class="mx-auto max-w-3xl space-y-4">
  <div class="flex items-center justify-between gap-3">
    <a href="/pos" class="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent">
      <ArrowLeft size={16} />
      Volver al POS
    </a>
  </div>

  <section class="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
    <div class="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
      <div>
        <p class="text-sm font-medium text-primary">Farmacia Villamore</p>
        <h1 class="mt-1 flex items-center gap-2 text-2xl font-bold">
          <ReceiptText size={24} />
          Recibo de venta #{data.venta.numero}
        </h1>
        <p class="mt-1 text-sm text-muted-foreground">{fecha}</p>
      </div>
      <div class="text-right">
        <p class="text-sm text-muted-foreground">Estado</p>
        <p class="font-semibold">{data.venta.estado}</p>
        <p class="mt-2 text-sm text-muted-foreground">Método</p>
        <p class="font-semibold">{data.venta.metodoPago}</p>
      </div>
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <div class="rounded-xl bg-muted/40 p-3 text-sm">
        <p class="text-muted-foreground">Cliente / receptor</p>
        <p class="font-medium">{data.venta.nombreReceptor ?? 'Consumidor final'}</p>
        <p class="text-muted-foreground">NIT: {data.venta.nitReceptor ?? 'CF'}</p>
        <p class="text-muted-foreground">{data.venta.direccionReceptor ?? 'Sin dirección'}</p>
      </div>
      <div class="rounded-xl bg-muted/40 p-3 text-sm">
        <p class="text-muted-foreground">Pago</p>
        <p>Total: <span class="font-semibold">Q {data.venta.total.toFixed(2)}</span></p>
        <p>Efectivo recibido: {data.venta.efectivoRecibido === null ? '—' : `Q ${data.venta.efectivoRecibido.toFixed(2)}`}</p>
        <p>Cambio: {data.venta.cambio === null ? '—' : `Q ${data.venta.cambio.toFixed(2)}`}</p>
      </div>
    </div>

    <div class="mt-5 overflow-x-auto">
      <table class="w-full min-w-[520px] text-sm">
        <thead>
          <tr class="border-b text-left text-muted-foreground">
            <th class="py-2 pr-3 font-medium">Presentación</th>
            <th class="py-2 pr-3 font-medium">Cant.</th>
            <th class="py-2 pr-3 font-medium">Precio</th>
            <th class="py-2 pr-3 font-medium">Descuento</th>
            <th class="py-2 text-right font-medium">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {#each data.items as item (item.id)}
            <tr class="border-b last:border-0">
              <td class="py-2 pr-3">{item.presentacionId}</td>
              <td class="py-2 pr-3">{item.cantidad}</td>
              <td class="py-2 pr-3">Q {item.precioUnit.toFixed(2)}</td>
              <td class="py-2 pr-3">Q {item.descuento.toFixed(2)}</td>
              <td class="py-2 text-right font-medium">Q {item.subtotal.toFixed(2)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="mt-5 ml-auto max-w-xs space-y-2 text-sm">
      <div class="flex justify-between"><span class="text-muted-foreground">Subtotal</span><span>Q {data.venta.subtotal.toFixed(2)}</span></div>
      <div class="flex justify-between"><span class="text-muted-foreground">Descuento</span><span>Q {data.venta.descuento.toFixed(2)}</span></div>
      <div class="flex justify-between"><span class="text-muted-foreground">Impuesto</span><span>Q {data.venta.impuesto.toFixed(2)}</span></div>
      <div class="flex justify-between border-t pt-2 text-base font-semibold"><span>Total</span><span>Q {data.venta.total.toFixed(2)}</span></div>
    </div>

    {#if data.pagos.length > 0}
      <div class="mt-5 border-t pt-4">
        <h2 class="font-semibold">Pagos</h2>
        <div class="mt-2 space-y-1 text-sm">
          {#each data.pagos as pago (pago.id)}
            <div class="flex justify-between">
              <span class="text-muted-foreground">{pago.metodoPago}</span>
              <span>Q {pago.monto.toFixed(2)}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </section>
</div>
