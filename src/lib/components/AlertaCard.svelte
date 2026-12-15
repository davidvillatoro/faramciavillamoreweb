<script lang="ts">
  import Ban from 'lucide-svelte/icons/ban'
  import Boxes from 'lucide-svelte/icons/boxes'
  import Clock from 'lucide-svelte/icons/clock'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import type { Alerta } from '#lib/server/alertas.js'

  let { alerta }: { alerta: Alerta } = $props()

  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const etiquetas: Record<Alerta['tipo'], string> = {
    stockBajo: 'Stock bajo',
    proximoVencer: 'Próximo a vencer',
    vencido: 'Vencido',
    danoRetiro: 'Dañado / Retirado',
  }

  let Icono = $derived(
    alerta.tipo === 'stockBajo'
      ? Boxes
      : alerta.tipo === 'proximoVencer'
        ? Clock
        : alerta.tipo === 'vencido'
          ? TriangleAlert
          : Ban,
  )

  let clases = $derived(
    alerta.nivel === 'critico'
      ? 'border-destructive/40 bg-destructive/5 text-destructive'
      : 'border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300',
  )
</script>

<article class="rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition hover:border-primary/30 motion-safe:animate-in motion-safe:fade-in">
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium {clases}">
          <Icono size={12} strokeWidth={2} />
          {etiquetas[alerta.tipo]}
        </span>
        {#if alerta.nivel === 'critico'}
          <span class="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
            Crítico
          </span>
        {/if}
      </div>
      <p class="mt-3 truncate text-sm font-semibold">{alerta.titulo}</p>
      <p class="mt-1 text-xs text-muted-foreground">{alerta.detalle}</p>
      {#if alerta.fechaVencimiento}
        <p class="mt-1 text-xs text-muted-foreground">
          Vence: {formatoFecha.format(new Date(alerta.fechaVencimiento))}
        </p>
      {/if}
    </div>
    {#if alerta.loteId}
      <a
        href={`/inventario/${alerta.loteId}`}
        class="shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
      >
        Ver lote
      </a>
    {/if}
  </div>
</article>
