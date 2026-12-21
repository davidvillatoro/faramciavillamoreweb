<script lang="ts">
  import Ban from 'lucide-svelte/icons/ban';
  import Boxes from 'lucide-svelte/icons/boxes';
  import Clock from 'lucide-svelte/icons/clock';
  import PackageX from 'lucide-svelte/icons/package-x';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import type { Alerta } from '#lib/server/alertas.js';
  import EtiquetaEstado from './EtiquetaEstado.svelte';

  let { alerta }: { alerta: Alerta } = $props();

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  type TonoAlerta = 'peligro' | 'aviso' | 'neutro';

  const metas: Record<Alerta['tipo'], { etiqueta: string; icono: typeof Boxes; tono: TonoAlerta }> = {
    stockAgotado: { etiqueta: 'Stock agotado', icono: PackageX, tono: 'peligro' },
    stockBajo: { etiqueta: 'Stock bajo', icono: Boxes, tono: 'aviso' },
    proximoVencer: { etiqueta: 'Próximo a vencer', icono: Clock, tono: 'aviso' },
    vencido: { etiqueta: 'Vencido', icono: TriangleAlert, tono: 'peligro' },
    danoRetiro: { etiqueta: 'Dañado / Retirado', icono: Ban, tono: 'neutro' },
  };

  let datos = $derived(metas[alerta.tipo]);
  let Icono = $derived(datos.icono);
  let tono = $derived(datos.tono);

  const estilosIcono = {
    peligro: 'bg-destructive-soft text-destructive',
    aviso: 'bg-warning-soft text-warning-foreground',
    neutro: 'bg-secondary text-muted-foreground',
  } as const;
</script>

<article class="tarjeta flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
  <div class="flex min-w-0 items-start gap-3">
    <span class="flex size-9 shrink-0 items-center justify-center rounded-xl {estilosIcono[tono]}">
      <Icono size={17} strokeWidth={1.9} />
    </span>
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <EtiquetaEstado {tono}>{datos.etiqueta}</EtiquetaEstado>
        {#if alerta.nivel === 'critico'}
          <EtiquetaEstado tono="peligro">Crítico</EtiquetaEstado>
        {/if}
      </div>
      <p class="mt-2.5 text-sm leading-5 font-semibold text-foreground">{alerta.titulo}</p>
      <p class="mt-1 text-xs leading-4 text-muted-foreground">{alerta.detalle}</p>
      {#if alerta.fechaVencimiento}
        <p class="mt-1 text-xs text-muted-foreground">
          Vence: {formatoFecha.format(new Date(alerta.fechaVencimiento))}
        </p>
      {/if}
    </div>
  </div>
  {#if alerta.loteId}
    <a href={`/inventario/${alerta.loteId}`} class="boton boton-secundario boton-sm shrink-0">
      Ver lote
    </a>
  {/if}
</article>
