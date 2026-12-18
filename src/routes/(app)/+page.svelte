<script lang="ts">
  import { formatearTextoVisible } from '#lib/texto.js'
  import Package from 'lucide-svelte/icons/package'
  import Receipt from 'lucide-svelte/icons/receipt'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import NavItem from '#lib/components/NavItem.svelte'
  import StatCard from '#lib/components/StatCard.svelte'
  import { navegacionPorRol } from '#lib/config/navegacion.js'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  let secciones = $derived(navegacionPorRol(data.usuario.rol))
  let accesosDirectos = $derived(secciones.slice(0, 6))
  let esAdmin = $derived(data.esAdmin)

  const formatoNumero = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 })
  const formatoFecha = new Intl.DateTimeFormat('es-PY', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  function formatearFecha(fecha: Date | string): string {
    return formatoFecha.format(new Date(fecha))
  }

  function formatearFechaIso(fecha: Date | string): string {
    return new Date(fecha).toISOString()
  }
</script>

<div class="space-y-6">
  <section class="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
    <p class="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">Resumen</p>
    <h2 class="mt-2 text-2xl font-semibold text-foreground">Hola, {formatearTextoVisible(data.usuario.nombre)}</h2>
    <p class="mt-2 text-sm text-muted-foreground">
      {#if esAdmin}
        Métricas reales de inventario, ventas y actividad de VillaMore.
      {:else}
        Métricas reales de inventario de VillaMore.
      {/if}
      Rol: {data.usuario.rol}.
    </p>
  </section>

  <section
    class="grid gap-4 {esAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'}"
    aria-label="Métricas principales"
  >
    <StatCard
      titulo="Productos totales"
      valor={formatoNumero.format(data.metricas.productosTotales)}
      descripcion="Productos registrados en el catálogo"
      icono={Package}
    />
    {#if data.esAdmin}
      <StatCard
        titulo="Ventas del mes"
        valor={formatoNumero.format(data.metricas.ventasMes)}
        descripcion="Suma de ventas no anuladas en el mes calendario"
        icono={Receipt}
      />
    {/if}
    <StatCard
      titulo="Alertas de stock"
      valor={formatoNumero.format(data.metricas.alertasStock)}
      descripcion="Registros activos bajo el mínimo"
      icono={TriangleAlert}
    />
  </section>

  <section class="grid gap-6 {esAdmin ? 'xl:grid-cols-[1.25fr_0.75fr]' : ''}">
    {#if data.esAdmin}
      <div class="rounded-xl border bg-card p-5 text-card-foreground shadow-sm">
        <h2 class="text-lg font-semibold">Actividad reciente</h2>
        <p class="mt-1 text-sm text-muted-foreground">Últimas ventas registradas.</p>

        <ul class="mt-5 divide-y">
          {#each data.actividadReciente as actividad (actividad.id)}
            <li class="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <p class="truncate text-sm font-medium">{actividad.titulo}</p>
                <p class="mt-1 truncate text-xs text-muted-foreground">{actividad.descripcion}</p>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-sm font-semibold">{formatoNumero.format(actividad.monto)}</p>
                <time class="mt-1 block text-xs text-muted-foreground" datetime={formatearFechaIso(actividad.fecha)}>
                  {formatearFecha(actividad.fecha)}
                </time>
              </div>
            </li>
          {:else}
            <li class="py-8 text-center text-sm text-muted-foreground">Aún no hay actividad reciente.</li>
          {/each}
        </ul>
      </div>
    {/if}

    <div class="rounded-xl border bg-card p-5 text-card-foreground shadow-sm">
      <h2 class="text-lg font-semibold">Accesos directos</h2>
      <p class="mt-1 text-sm text-muted-foreground">Secciones permitidas para tu rol.</p>

      <div class="mt-5 space-y-2">
        {#each accesosDirectos as seccion (seccion.id)}
          <div class="rounded-lg border p-2 transition hover:border-primary/30 motion-safe:animate-in motion-safe:fade-in">
            <NavItem {seccion} activo={seccion.id === 'inicio'} />
          </div>
        {/each}
      </div>
    </div>
  </section>
</div>
