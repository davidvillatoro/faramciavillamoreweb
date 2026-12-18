<script lang="ts">
  import ArrowLeft from 'lucide-svelte/icons/arrow-left';
  import History from 'lucide-svelte/icons/history';
  import Printer from 'lucide-svelte/icons/printer';
  import Recibo from '#lib/components/Recibo.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  function imprimir() {
    window.print();
  }
</script>

<svelte:head>
  <title>Recibo venta #{data.recibo.venta.numero} | VillaMore</title>
</svelte:head>

<div class="space-y-5">
  <div class="no-imprimir mx-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
      <a href={`/ventas/${data.recibo.venta.id}`} class="boton boton-secundario">
        <ArrowLeft size={16} strokeWidth={1.9} />
        Volver al detalle
      </a>
      <a href="/ventas" class="boton boton-fantasma">
        <History size={16} strokeWidth={1.9} />
        Historial
      </a>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <p class="hidden text-xs text-muted-foreground sm:block">
        Para PDF: imprimir y elegir “Guardar como PDF”.
      </p>
      <button type="button" onclick={imprimir} class="boton boton-primario">
        <Printer size={16} strokeWidth={1.9} />
        Imprimir / reimprimir
      </button>
    </div>
  </div>

  <Recibo recibo={data.recibo} />
</div>
