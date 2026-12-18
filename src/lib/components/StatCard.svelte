<script lang="ts">
  import type { ComponentType } from 'svelte';

  let {
    titulo,
    valor,
    descripcion = '',
    icono,
    tono = 'teal',
  }: {
    titulo: string;
    valor: string;
    descripcion?: string;
    icono: ComponentType;
    tono?: 'teal' | 'neutro' | 'aviso' | 'peligro';
  } = $props();

  let Icono = $derived(icono);

  const estilosIcono = {
    teal: 'bg-accent text-accent-foreground',
    neutro: 'bg-secondary text-muted-foreground',
    aviso: 'bg-warning-soft text-warning-foreground',
    peligro: 'bg-destructive-soft text-destructive',
  } as const;
</script>

<article class="tarjeta tarjeta-interactiva p-5">
  <div class="flex items-start justify-between gap-4">
    <div class="min-w-0">
      <p class="text-[0.8125rem] font-medium text-muted-foreground">{titulo}</p>
      <p class="mt-2 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums">
        {valor}
      </p>
      {#if descripcion}
        <p class="mt-2.5 text-xs leading-4 text-muted-foreground">{descripcion}</p>
      {/if}
    </div>
    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl {estilosIcono[tono]}">
      <Icono size={19} strokeWidth={1.8} />
    </span>
  </div>
</article>
