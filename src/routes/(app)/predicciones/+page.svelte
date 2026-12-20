<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { formatearTextoVisible } from '#lib/texto.js';
  import StatCard from '#lib/components/StatCard.svelte';
  import BarChart3 from 'lucide-svelte/icons/bar-chart-3';
  import ShoppingCart from 'lucide-svelte/icons/shopping-cart';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import PackageX from 'lucide-svelte/icons/package-x';
  import CalendarClock from 'lucide-svelte/icons/calendar-clock';
  import RefreshCw from 'lucide-svelte/icons/refresh-cw';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  type FilaPronostico = PageProps['data']['pronosticos'][number];
  type Pronostico = FilaPronostico['pronostico'];
  type EntradaPronostico = {
    presentacionId: string;
    nombreProducto: string;
    nombreTipoPresentacion: string;
    horizontes: Partial<Record<number, Pronostico>>;
  };

  // Igual que la constante del servidor (SPEC 16: DIAS_VENCIMIENTO_ALERTA = 90).
  const DIAS_ALERTA_VENCIMIENTO = 90;
  const HORIZONTES = [7, 14, 30];

  const num = (v: number) => new Intl.NumberFormat('es-GT', { maximumFractionDigits: 2 }).format(v ?? 0);
  const fechaHora = (v: string | Date) => new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(v));

  // Una fila por presentación con sus 3 horizontes (7/14/30).
  const pronosticosPorPresentacion = $derived.by(() => {
    const mapa = new Map<string, EntradaPronostico>();
    for (const fila of data.pronosticos) {
      let entrada = mapa.get(fila.pronostico.presentacionId);
      if (!entrada) {
        entrada = {
          presentacionId: fila.pronostico.presentacionId,
          nombreProducto: fila.nombreProducto,
          nombreTipoPresentacion: fila.nombreTipoPresentacion,
          horizontes: {},
        };
        mapa.set(fila.pronostico.presentacionId, entrada);
      }
      entrada.horizontes[fila.pronostico.horizonteDias] = fila.pronostico;
    }
    return [...mapa.values()];
  });

  const resumen = $derived({
    analizadas: data.reorden.length,
    requierenReorden: data.reorden.filter((f) => f.recomendacion.requiereReorden).length,
    faltantes: data.reorden.filter((f) => f.recomendacion.faltante).length,
    porVencer: data.reorden.filter(
      (f) => f.recomendacion.diasParaVencer !== null && f.recomendacion.diasParaVencer <= DIAS_ALERTA_VENCIMIENTO,
    ).length,
  });

  let recalculando = $state(false);
  let aviso = $state<{ tono: 'exito' | 'error'; texto: string } | null>(null);

  async function recalcular() {
    recalculando = true;
    aviso = null;
    try {
      const respuesta = await fetch('/api/analytics/recalcular', { method: 'POST' });
      const cuerpo = (await respuesta.json().catch(() => null)) as {
        message?: string;
        filasProcesadas?: number;
      } | null;

      if (!respuesta.ok) {
        aviso = { tono: 'error', texto: cuerpo?.message ?? 'No se pudo recalcular.' };
        return;
      }

      aviso = { tono: 'exito', texto: `Recálculo completado: ${cuerpo?.filasProcesadas ?? 0} filas procesadas.` };
      await invalidateAll();
    } catch {
      aviso = { tono: 'error', texto: 'No se pudo conectar con el servidor.' };
    } finally {
      recalculando = false;
    }
  }
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
    <div>
      <p class="text-xs font-semibold tracking-wide text-primary uppercase">Analítica</p>
      <h1 class="titulo-pagina mt-1.5">Predicciones de demanda</h1>
      <p class="subtitulo-pagina mt-2">
        Pronósticos WMA a 7, 14 y 30 días y recomendaciones de reorden por presentación. Se recalcula solo si la última corrida tiene más de 24 horas.
      </p>
    </div>
    <button type="button" class="boton boton-primario" onclick={recalcular} disabled={recalculando}>
      <RefreshCw size={16} strokeWidth={1.9} class={recalculando ? 'animate-spin' : ''} />
      {recalculando ? 'Recalculando…' : 'Recalcular'}
    </button>
  </section>

  {#if aviso}
    <p
      class="rounded-xl px-4 py-3 text-sm {aviso.tono === 'exito'
        ? 'bg-accent text-accent-foreground'
        : 'bg-destructive-soft text-destructive'}"
      role="status"
    >
      {aviso.texto}
    </p>
  {/if}

  <section class="tarjeta flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm">
    <h2 class="seccion-titulo">Última corrida</h2>
    {#if data.corrida}
      <span
        class="badge-base {data.corrida.estado === 'EXITO'
          ? 'badge-exito'
          : data.corrida.estado === 'ERROR'
            ? 'badge-peligro'
            : 'badge-aviso'}"
      >
        {data.corrida.estado}
      </span>
      <span class="text-muted-foreground">
        Inicio: <span class="text-foreground tabular-nums">{fechaHora(data.corrida.inicioEn)}</span>
      </span>
      {#if data.corrida.finEn}
        <span class="text-muted-foreground">
          Fin: <span class="text-foreground tabular-nums">{fechaHora(data.corrida.finEn)}</span>
        </span>
      {/if}
      <span class="text-muted-foreground">
        Filas: <span class="text-foreground tabular-nums">{num(data.corrida.filasProcesadas)}</span>
      </span>
      {#if data.corrida.mensaje}
        <span class="text-muted-foreground">{data.corrida.mensaje}</span>
      {/if}
    {:else}
      <span class="text-muted-foreground">Sin corridas registradas todavía.</span>
    {/if}
  </section>

  <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard titulo="Presentaciones analizadas" valor={String(resumen.analizadas)} descripcion="Con stock y pronóstico calculado" icono={BarChart3} />
    <StatCard titulo="Requieren reorden" valor={String(resumen.requierenReorden)} descripcion="Stock por debajo del punto de reorden" icono={ShoppingCart} tono="aviso" />
    <StatCard titulo="Con faltante" valor={String(resumen.faltantes)} descripcion="Stock en 0 o solicitud pendiente" icono={PackageX} tono="peligro" />
    <StatCard titulo="Por vencer (≤ 90 días)" valor={String(resumen.porVencer)} descripcion="Lote disponible más próximo" icono={CalendarClock} tono={resumen.porVencer > 0 ? 'aviso' : 'teal'} />
  </section>

  <section class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Recomendaciones de reorden</h2>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Punto de reorden = demanda diaria media × 7 días + stock de seguridad (z = 1.65, σ sobre 30 días).
      </p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[820px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th class="tabla-celda">Producto</th>
            <th class="tabla-celda">Presentación</th>
            <th class="tabla-celda text-right">Demanda media/día</th>
            <th class="tabla-celda text-right">Punto de reorden</th>
            <th class="tabla-celda text-right">Stock</th>
            <th class="tabla-celda text-right">Sugerido</th>
            <th class="tabla-celda">Alertas</th>
          </tr>
        </thead>
        <tbody>
          {#each data.reorden as fila (fila.recomendacion.presentacionId)}
            {@const r = fila.recomendacion}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(fila.nombreProducto)}</td>
              <td class="tabla-celda text-muted-foreground">{formatearTextoVisible(fila.nombreTipoPresentacion)}</td>
              <td class="tabla-celda text-right tabular-nums">{num(r.demandaDiariaMedia)}</td>
              <td class="tabla-celda text-right tabular-nums">{num(r.puntoReorden)}</td>
              <td class="tabla-celda text-right tabular-nums">{num(r.stockActual)}</td>
              <td class="tabla-celda text-right tabular-nums">
                {#if r.requiereReorden}
                  <span class="badge-base badge-aviso">{num(r.cantidadSugerida)}</span>
                {:else}
                  <span class="text-muted-foreground">0</span>
                {/if}
              </td>
              <td class="tabla-celda">
                <div class="flex flex-wrap gap-1.5">
                  {#if r.requiereReorden}
                    <span class="badge-base badge-aviso">Reorden</span>
                  {/if}
                  {#if r.faltante}
                    <span class="badge-base badge-peligro">Faltante</span>
                  {/if}
                  {#if r.diasParaVencer !== null && r.diasParaVencer < 0}
                    <span class="badge-base badge-peligro">Lote vencido</span>
                  {:else if r.diasParaVencer !== null && r.diasParaVencer <= DIAS_ALERTA_VENCIMIENTO}
                    <span class="badge-base badge-aviso">Vence en {r.diasParaVencer} d</span>
                  {/if}
                  {#if !r.requiereReorden && !r.faltante && (r.diasParaVencer === null || r.diasParaVencer > DIAS_ALERTA_VENCIMIENTO)}
                    <span class="badge-base badge-exito">Sin alertas</span>
                  {/if}
                </div>
              </td>
            </tr>
          {:else}
            <tr>
              <td class="tabla-celda text-muted-foreground" colspan="7">
                Sin recomendaciones. Usa "Recalcular" para generar los datos.
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="tarjeta overflow-hidden">
    <div class="px-5 py-4">
      <h2 class="seccion-titulo">Pronósticos de demanda</h2>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Promedio ponderado lineal (WMA) sobre la ventana de 30 días, contando los días sin venta como 0.
      </p>
    </div>
    <div class="overflow-x-auto border-t border-border">
      <table class="w-full min-w-[720px] text-sm">
        <thead class="tabla-cabecera">
          <tr>
            <th class="tabla-celda">Producto</th>
            <th class="tabla-celda">Presentación</th>
            {#each HORIZONTES as horizonte}
              <th class="tabla-celda text-right">{horizonte} días (total)</th>
              <th class="tabla-celda text-right">{horizonte} días (diario)</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each pronosticosPorPresentacion as entrada (entrada.presentacionId)}
            <tr class="fila-tabla border-b border-border last:border-b-0">
              <td class="tabla-celda font-medium text-foreground">{formatearTextoVisible(entrada.nombreProducto)}</td>
              <td class="tabla-celda text-muted-foreground">{formatearTextoVisible(entrada.nombreTipoPresentacion)}</td>
              {#each HORIZONTES as horizonte}
                {@const pronostico = entrada.horizontes[horizonte]}
                <td class="tabla-celda text-right tabular-nums">
                  {pronostico ? num(pronostico.pronosticoTotal) : '—'}
                </td>
                <td class="tabla-celda text-right tabular-nums text-muted-foreground">
                  {pronostico ? num(pronostico.pronosticoDiario) : '—'}
                </td>
              {/each}
            </tr>
          {:else}
            <tr>
              <td class="tabla-celda text-muted-foreground" colspan="8">
                Sin pronósticos. Usa "Recalcular" para generar los datos.
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
</div>
