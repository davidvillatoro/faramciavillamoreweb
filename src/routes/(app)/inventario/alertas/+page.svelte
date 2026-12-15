<script lang="ts">
  import { enhance } from '$app/forms'
  import Ban from 'lucide-svelte/icons/ban'
  import Boxes from 'lucide-svelte/icons/boxes'
  import Clock from 'lucide-svelte/icons/clock'
  import RefreshCw from 'lucide-svelte/icons/refresh-cw'
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
  import AlertaCard from '#lib/components/AlertaCard.svelte'
  import StatCard from '#lib/components/StatCard.svelte'
  import { mostrarToast } from '#lib/toast.svelte.js'
  import type { TipoAlerta } from '#lib/server/alertas.js'
  import type { PageProps } from './$types'

  let { data, form }: PageProps = $props()

  let procesando = $state(false)
  let formularioAvisado: unknown = null

  $effect(() => {
    if (form && 'exito' in form && form.exito) {
      if (formularioAvisado !== form) {
        formularioAvisado = form
        mostrarToast(form.exito)
      }
    }
  })

  $effect(() => {
    if (!form || formularioAvisado === form) return
    if ('error' in form && form.error) {
      formularioAvisado = form
      mostrarToast(form.error, 'error')
    }
  })

  const pestanas: Array<{ valor: TipoAlerta | null; etiqueta: string }> = [
    { valor: null, etiqueta: 'Todas' },
    { valor: 'stockBajo', etiqueta: 'Stock bajo' },
    { valor: 'proximoVencer', etiqueta: 'Próximos a vencer' },
    { valor: 'vencido', etiqueta: 'Vencidos' },
    { valor: 'danoRetiro', etiqueta: 'Dañados / Retirados' },
  ]

  const secciones = $derived([
    { tipo: 'stockBajo' as TipoAlerta, titulo: 'Stock bajo', alertas: data.stockBajo },
    { tipo: 'proximoVencer' as TipoAlerta, titulo: 'Próximos a vencer (30 días)', alertas: data.proximasAVencer },
    { tipo: 'vencido' as TipoAlerta, titulo: 'Vencidos con existencias', alertas: data.vencidos },
    { tipo: 'danoRetiro' as TipoAlerta, titulo: 'Dañados o retirados', alertas: data.danadosRetirados },
  ])

  const visibles = $derived(
    data.tipo ? secciones.filter((seccion) => seccion.tipo === data.tipo) : secciones,
  )

  function enlacePestana(valor: TipoAlerta | null): string {
    return valor === null ? '/inventario/alertas' : `/inventario/alertas?tipo=${valor}`
  }
</script>

<div class="space-y-6">
  <div class="flex flex-wrap items-center justify-between gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
    <div>
      <h2 class="text-lg font-semibold text-foreground">Alertas de inventario</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Productos bajo el mínimo, vencimientos próximos y lotes con estado crítico.
      </p>
    </div>
    {#if data.puedeModificar}
      <form
        method="POST"
        action="?/marcarEstados"
        use:enhance={() => {
          procesando = true
          return async ({ update }) => {
            procesando = false
            await update()
          }
        }}
      >
        <button
          type="submit"
          disabled={procesando}
          class="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} strokeWidth={1.8} class={procesando ? 'animate-spin' : ''} />
          Actualizar estados
        </button>
      </form>
    {/if}
  </div>

  <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Resumen de alertas">
    <StatCard
      titulo="Stock bajo"
      valor={String(data.stockBajo.length)}
      descripcion="Presentaciones bajo el mínimo"
      icono={Boxes}
    />
    <StatCard
      titulo="Por vencer"
      valor={String(data.proximasAVencer.length)}
      descripcion="Lotes que vencen en 30 días"
      icono={Clock}
    />
    <StatCard
      titulo="Vencidos"
      valor={String(data.vencidos.length)}
      descripcion="Con existencias disponibles"
      icono={TriangleAlert}
    />
    <StatCard
      titulo="Dañados / Retirados"
      valor={String(data.danadosRetirados.length)}
      descripcion="Lotes con estado crítico"
      icono={Ban}
    />
  </section>

  <nav class="flex flex-wrap gap-2" aria-label="Filtrar alertas">
    {#each pestanas as pestana (pestana.etiqueta)}
      <a
        href={enlacePestana(pestana.valor)}
        class="rounded-lg border px-3 py-1.5 text-sm font-medium transition {data.tipo === pestana.valor
          ? 'border-primary bg-primary/10 text-primary'
          : 'hover:bg-accent'}"
      >
        {pestana.etiqueta}
      </a>
    {/each}
  </nav>

  {#if data.total === 0}
    <div class="rounded-xl border bg-card p-8 text-center">
      <p class="text-sm font-medium text-foreground">No hay alertas activas.</p>
      <p class="mt-1 text-xs text-muted-foreground">
        El inventario está dentro de los parámetros configurados.
      </p>
    </div>
  {:else}
    <div class="space-y-6">
      {#each visibles as seccion (seccion.tipo)}
        <section class="space-y-3">
          <h3 class="text-sm font-semibold text-foreground">
            {seccion.titulo}
            <span class="ml-1 text-muted-foreground">({seccion.alertas.length})</span>
          </h3>
          {#if seccion.alertas.length === 0}
            <p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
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
