<script lang="ts">
  import { enhance } from '$app/forms';
  import Ban from 'lucide-svelte/icons/ban';
  import Boxes from 'lucide-svelte/icons/boxes';
  import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
  import Clock from 'lucide-svelte/icons/clock';
  import PackageX from 'lucide-svelte/icons/package-x';
  import RefreshCw from 'lucide-svelte/icons/refresh-cw';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import AlertaCard from '#lib/components/AlertaCard.svelte';
  import StatCard from '#lib/components/StatCard.svelte';
  import { mostrarToast } from '#lib/toast.svelte.js';
  import type { TipoAlerta } from '#lib/server/alertas.js';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();

  let procesando = $state(false);
  let formularioAvisado: unknown = null;

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form;
        mostrarToast(form.exito);
      }
    }
  });

  $effect(() => {
    if (!form || formularioAvisado === form) return;
    if ('error' in form && form.error) {
      formularioAvisado = form;
      mostrarToast(form.error, 'error');
    }
  });

  const pestanas: Array<{ valor: TipoAlerta | null; etiqueta: string }> = [
    { valor: null, etiqueta: 'Todas' },
    { valor: 'stockAgotado', etiqueta: 'Stock agotado' },
    { valor: 'stockBajo', etiqueta: 'Stock bajo' },
    { valor: 'proximoVencer', etiqueta: 'Próximos a vencer' },
    { valor: 'vencido', etiqueta: 'Vencidos' },
    { valor: 'danoRetiro', etiqueta: 'Dañados / Retirados' },
  ];

  const secciones = $derived([
    { tipo: 'stockAgotado' as TipoAlerta, titulo: 'Stock agotado', alertas: data.stockAgotados },
    { tipo: 'stockBajo' as TipoAlerta, titulo: 'Stock bajo', alertas: data.stockBajo },
    {
      tipo: 'proximoVencer' as TipoAlerta,
      titulo: 'Próximos a vencer (30 días)',
      alertas: data.proximasAVencer,
    },
    { tipo: 'vencido' as TipoAlerta, titulo: 'Vencidos con existencias', alertas: data.vencidos },
    { tipo: 'danoRetiro' as TipoAlerta, titulo: 'Dañados o retirados', alertas: data.danadosRetirados },
  ]);

  const visibles = $derived(
    data.tipo ? secciones.filter((seccion) => seccion.tipo === data.tipo) : secciones,
  );

  function enlacePestana(valor: TipoAlerta | null): string {
    return valor === null ? '/inventario/alertas' : `/inventario/alertas?tipo=${valor}`;
  }
</script>

<div class="space-y-6">
  <section class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="titulo-pagina">Vencimientos y stock</h2>
      <p class="subtitulo-pagina mt-2">
        Productos agotados, por debajo del mínimo, vencimientos próximos y lotes con estado crítico.
      </p>
    </div>
    {#if data.puedeModificar}
      <form
        method="POST"
        action="?/marcarEstados"
        use:enhance={() => {
          procesando = true;
          return async ({ update }) => {
            procesando = false;
            await update();
          };
        }}
      >
        <button type="submit" disabled={procesando} class="boton boton-secundario">
          <RefreshCw size={16} strokeWidth={1.9} class={procesando ? 'animate-spin' : ''} />
          Actualizar estados
        </button>
      </form>
    {/if}
  </section>

  <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" aria-label="Resumen de alertas">
    <StatCard
      titulo="Stock agotado"
      valor={String(data.stockAgotados.length)}
      descripcion="Presentaciones sin existencias"
      icono={PackageX}
      tono={data.stockAgotados.length > 0 ? 'peligro' : 'teal'}
    />
    <StatCard
      titulo="Stock bajo"
      valor={String(data.stockBajo.length)}
      descripcion="Sobre cero y hasta el mínimo"
      icono={Boxes}
      tono={data.stockBajo.length > 0 ? 'aviso' : 'teal'}
    />
    <StatCard
      titulo="Por vencer"
      valor={String(data.proximasAVencer.length)}
      descripcion="Lotes que vencen en 30 días"
      icono={Clock}
      tono={data.proximasAVencer.length > 0 ? 'aviso' : 'teal'}
    />
    <StatCard
      titulo="Vencidos"
      valor={String(data.vencidos.length)}
      descripcion="Con existencias disponibles"
      icono={TriangleAlert}
      tono={data.vencidos.length > 0 ? 'peligro' : 'teal'}
    />
    <StatCard
      titulo="Dañados / Retirados"
      valor={String(data.danadosRetirados.length)}
      descripcion="Lotes con estado crítico"
      icono={Ban}
      tono="neutro"
    />
  </section>

  <nav
    class="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-[var(--shadow-card)]"
    aria-label="Filtrar alertas"
  >
    {#each pestanas as pestana (pestana.etiqueta)}
      <a
        href={enlacePestana(pestana.valor)}
        aria-current={data.tipo === pestana.valor ? 'page' : undefined}
        class="shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-[background-color,color] duration-150 {data.tipo ===
        pestana.valor
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
      >
        {pestana.etiqueta}
      </a>
    {/each}
  </nav>

  {#if data.total === 0}
    <div class="tarjeta flex flex-col items-center gap-2 p-10 text-center">
      <span class="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <CheckCircle2 size={21} strokeWidth={1.8} />
      </span>
      <p class="mt-1 text-sm font-medium text-foreground">No hay alertas activas</p>
      <p class="text-sm text-muted-foreground">
        El inventario está dentro de los parámetros configurados.
      </p>
    </div>
  {:else}
    <div class="space-y-7">
      {#each visibles as seccion (seccion.tipo)}
        <section class="space-y-3">
          <div class="flex items-center gap-2">
            <h3 class="seccion-titulo">{seccion.titulo}</h3>
            <span class="badge-base badge-neutro tabular-nums">{seccion.alertas.length}</span>
          </div>
          {#if seccion.alertas.length === 0}
            <p class="rounded-xl border border-dashed border-border bg-card px-4 py-5 text-sm text-muted-foreground">
              Sin alertas en esta categoría.
            </p>
          {:else}
            <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {#each seccion.alertas as alerta (alerta.id)}
                <AlertaCard {alerta} />
              {/each}
            </div>
          {/if}
        </section>
      {/each}
    </div>
  {/if}
</div>
