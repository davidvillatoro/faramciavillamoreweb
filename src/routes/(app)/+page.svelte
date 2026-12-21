<script lang="ts">
  import ArrowRight from 'lucide-svelte/icons/arrow-right';
  import Ban from 'lucide-svelte/icons/ban';
  import Boxes from 'lucide-svelte/icons/boxes';
  import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
  import Clock from 'lucide-svelte/icons/clock';
  import Package from 'lucide-svelte/icons/package';
  import PackageX from 'lucide-svelte/icons/package-x';
  import Plus from 'lucide-svelte/icons/plus';
  import Receipt from 'lucide-svelte/icons/receipt';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import EtiquetaEstado from '#lib/components/EtiquetaEstado.svelte';
  import StatCard from '#lib/components/StatCard.svelte';
  import { seccionPorId } from '#lib/config/navegacion.js';
  import { formatearTextoVisible } from '#lib/texto.js';
  import type { Alerta } from '#lib/server/alertas.js';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const formatoNumero = new Intl.NumberFormat('es-GT', { maximumFractionDigits: 0 });
  const formatoMoneda = new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
    maximumFractionDigits: 2,
  });
  const formatoFecha = new Intl.DateTimeFormat('es-GT', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha));
  }

  function formatearFechaIso(fecha: Date | string): string {
    return new Date(fecha).toISOString();
  }

  const etiquetasEstado: Record<string, { texto: string; tono: 'exito' | 'neutro' | 'aviso' | 'teal' }> = {
    COMPLETADA: { texto: 'Completada', tono: 'exito' },
    ANULADA: { texto: 'Anulada', tono: 'neutro' },
    PENDIENTE: { texto: 'Pendiente', tono: 'aviso' },
    FACTURADA: { texto: 'Facturada', tono: 'teal' },
  };

  function estadoVenta(estado: string) {
    return etiquetasEstado[estado] ?? { texto: estado, tono: 'neutro' as const };
  }

  const etiquetasAlerta: Record<Alerta['tipo'], { texto: string; tono: 'peligro' | 'aviso' | 'neutro'; icono: typeof Clock }> = {
    vencido: { texto: 'Vencido', tono: 'peligro', icono: TriangleAlert },
    stockAgotado: { texto: 'Agotado', tono: 'peligro', icono: PackageX },
    stockBajo: { texto: 'Stock bajo', tono: 'aviso', icono: Boxes },
    proximoVencer: { texto: 'Por vencer', tono: 'aviso', icono: Clock },
    danoRetiro: { texto: 'Dañado', tono: 'neutro', icono: Ban },
  };

  const estilosAlerta = {
    peligro: 'bg-destructive-soft text-destructive',
    aviso: 'bg-warning-soft text-warning-foreground',
    neutro: 'bg-secondary text-muted-foreground',
  } as const;

  let accesosRapidos = $derived(
    ['punto-venta', 'productos', 'inventario', 'alertas', 'ventas', 'reportes']
      .map((id) => seccionPorId(data.usuario.rol, id))
      .filter((seccion) => seccion !== null)
      .slice(0, 4),
  );
</script>

<div class="space-y-6">
  <section class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h2 class="titulo-pagina">Hola, {formatearTextoVisible(data.usuario.nombre)}</h2>
      <p class="subtitulo-pagina mt-2">
        {#if data.esAdmin}
          Esto es lo que está pasando hoy en VillaMore: ventas, inventario y alertas que requieren tu atención.
        {:else}
          Resumen actual del inventario y de las alertas que requieren revisión.
        {/if}
      </p>
    </div>
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      {#if data.esAdmin}
        <a href="/reportes" class="boton boton-secundario">Ver reportes</a>
      {/if}
      <a href="/pos" class="boton boton-primario">
        <Plus size={16} strokeWidth={2} />
        Nueva venta
      </a>
    </div>
  </section>

  <section
    class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 {data.esAdmin ? 'xl:grid-cols-5' : ''}"
    aria-label="Métricas principales"
  >
    <StatCard
      titulo="Productos totales"
      valor={formatoNumero.format(data.metricas.productosTotales)}
      descripcion="Productos registrados en el catálogo"
      icono={Package}
      tono="teal"
    />

    {#if data.esAdmin}
      <StatCard
        titulo="Ventas del día"
        valor={formatoMoneda.format(data.metricas.ventasHoy)}
        descripcion={`Mes en curso: ${formatoMoneda.format(data.metricas.ventasMes)}`}
        icono={Receipt}
        tono="teal"
      />
      <StatCard
        titulo="Próximos a vencer"
        valor={formatoNumero.format(data.metricas.productosPorVencer)}
        descripcion="Lotes que vencen en los próximos 30 días"
        icono={Clock}
        tono={data.metricas.productosPorVencer > 0 ? 'aviso' : 'neutro'}
      />
    {/if}

    <StatCard
      titulo="Stock agotado"
      valor={formatoNumero.format(data.metricas.alertasAgotados)}
      descripcion={data.metricas.alertasAgotados > 0
        ? 'Presentaciones sin existencias'
        : 'Ninguna presentación agotada'}
      icono={PackageX}
      tono={data.metricas.alertasAgotados > 0 ? 'peligro' : 'teal'}
    />
    <StatCard
      titulo="Stock bajo"
      valor={formatoNumero.format(data.metricas.alertasStock)}
      descripcion={data.metricas.alertasStock > 0
        ? 'Sobre cero y hasta el mínimo'
        : 'Sin presentaciones bajo el mínimo'}
      icono={TriangleAlert}
      tono={data.metricas.alertasStock > 0 ? 'aviso' : 'teal'}
    />
  </section>

  <section class="grid gap-6 {data.esAdmin ? 'xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.85fr)]' : 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]'}">
    {#if data.esAdmin}
      <article class="tarjeta overflow-hidden">
        <div class="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 class="seccion-titulo">Actividad reciente</h2>
            <p class="mt-1 text-sm text-muted-foreground">Últimas ventas registradas.</p>
          </div>
          <a href="/ventas" class="boton boton-fantasma boton-sm shrink-0">
            Ver todas
            <ArrowRight size={14} strokeWidth={1.9} />
          </a>
        </div>

        <ul class="divide-y divide-border">
          {#each data.actividadReciente as actividad (actividad.id)}
            {@const estado = estadoVenta(actividad.estado)}
            <li>
              <a
                href={`/ventas/${actividad.id}`}
                class="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-muted/60"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <Receipt size={16} strokeWidth={1.9} />
                  </span>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-foreground">{actividad.titulo}</p>
                    <p class="mt-0.5 truncate text-xs text-muted-foreground">
                      {formatearTextoVisible(actividad.descripcion)}
                    </p>
                  </div>
                </div>
                <div class="flex shrink-0 items-center gap-4">
                  <div class="hidden text-right sm:block">
                    <p class="text-sm font-semibold text-foreground tabular-nums">
                      {formatoMoneda.format(actividad.monto)}
                    </p>
                    <time
                      class="mt-0.5 block text-xs text-muted-foreground"
                      datetime={formatearFechaIso(actividad.fecha)}
                    >
                      {formatearFecha(actividad.fecha)}
                    </time>
                  </div>
                  <EtiquetaEstado tono={estado.tono}>{estado.texto}</EtiquetaEstado>
                </div>
              </a>
            </li>
          {:else}
            <li class="px-5 py-12 text-center">
              <p class="text-sm font-medium text-foreground">Aún no hay ventas registradas</p>
              <p class="mt-1 text-sm text-muted-foreground">Las ventas del día aparecerán aquí.</p>
            </li>
          {/each}
        </ul>
      </article>
    {/if}

    <article class="tarjeta flex flex-col overflow-hidden">
      <div class="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 class="seccion-titulo">Requieren atención</h2>
          <p class="mt-1 text-sm text-muted-foreground">
            {#if data.totalVencidos > 0}
              {data.totalVencidos} {data.totalVencidos === 1 ? 'lote vencido' : 'lotes vencidos'} y alertas de stock.
            {:else}
              Vencimientos, stock bajo y stock agotado del inventario.
            {/if}
          </p>
        </div>
        <a href="/inventario/alertas" class="boton boton-fantasma boton-sm shrink-0">
          Ver alertas
          <ArrowRight size={14} strokeWidth={1.9} />
        </a>
      </div>

      <ul class="flex-1 divide-y divide-border">
        {#each data.alertasRecientes.slice(0, 5) as alerta (alerta.id)}
          {@const meta = etiquetasAlerta[alerta.tipo]}
          {@const Icono = meta.icono}
          <li>
            <a
              href={alerta.loteId
                ? `/inventario/${alerta.loteId}`
                : `/inventario/alertas?tipo=${alerta.tipo}`}
              class="flex items-start gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-muted/60"
            >
              <span class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg {estilosAlerta[meta.tono]}">
                <Icono size={15} strokeWidth={1.9} />
              </span>
              <div class="min-w-0 flex-1">
                <p class="line-clamp-2 text-sm leading-5 font-medium text-foreground">
                  {alerta.titulo}
                </p>
                <p class="mt-0.5 line-clamp-2 text-xs leading-4 text-muted-foreground">
                  {alerta.detalle}
                </p>
              </div>
              <EtiquetaEstado tono={meta.tono} clase="mt-0.5 shrink-0">{meta.texto}</EtiquetaEstado>
            </a>
          </li>
        {:else}
          <li class="flex flex-col items-center gap-2 px-5 py-12 text-center">
            <span class="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <CheckCircle2 size={21} strokeWidth={1.8} />
            </span>
            <p class="mt-1 text-sm font-medium text-foreground">Todo en orden</p>
            <p class="text-sm text-muted-foreground">No hay alertas de inventario pendientes.</p>
          </li>
        {/each}
      </ul>
    </article>
  </section>

  {#if accesosRapidos.length > 0}
    <section aria-label="Accesos rápidos">
      <div class="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 class="seccion-titulo">Accesos rápidos</h2>
          <p class="mt-1 text-sm text-muted-foreground">Secciones disponibles para tu rol.</p>
        </div>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {#each accesosRapidos as seccion (seccion.id)}
          {@const Icono = seccion.icono}
          <a href={seccion.href} class="tarjeta tarjeta-interactiva group flex items-center gap-3 p-4">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Icono size={18} strokeWidth={1.8} />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-foreground">{seccion.titulo}</span>
              <span class="mt-0.5 block truncate text-xs text-muted-foreground">{seccion.grupo}</span>
            </span>
            <ArrowRight
              size={16}
              strokeWidth={1.8}
              class="shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </a>
        {/each}
      </div>
    </section>
  {/if}
</div>
