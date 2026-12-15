<script lang="ts">
  import Banknote from 'lucide-svelte/icons/banknote'
  import CreditCard from 'lucide-svelte/icons/credit-card'
  import Smartphone from 'lucide-svelte/icons/smartphone'
  import WalletCards from 'lucide-svelte/icons/wallet-cards'
  import X from 'lucide-svelte/icons/x'

  type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO'
  type PagoMixto = { metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'; monto: number }

  let {
    abierto = false,
    total = 0,
    procesando = false,
    metodoPago = $bindable<MetodoPago>('EFECTIVO'),
    efectivoRecibido = $bindable<number | null>(null),
    pagosMixtos = $bindable<PagoMixto[]>([]),
    alCerrar,
    alConfirmar,
  }: {
    abierto?: boolean
    total?: number
    procesando?: boolean
    metodoPago?: MetodoPago
    efectivoRecibido?: number | null
    pagosMixtos?: PagoMixto[]
    alCerrar: () => void
    alConfirmar: () => void
  } = $props()

  const cambio = $derived.by(() => {
    if (metodoPago !== 'EFECTIVO') return null
    if (efectivoRecibido === null || !Number.isFinite(efectivoRecibido)) return null
    return Math.round((efectivoRecibido - total) * 100) / 100
  })

  const totalMixto = $derived(
    Math.round(pagosMixtos.reduce((suma, pago) => suma + (Number.isFinite(pago.monto) ? pago.monto : 0), 0) * 100) / 100,
  )

  const pagoEfectivoMixto = $derived(
    Math.round(
      pagosMixtos
        .filter((pago) => pago.metodoPago === 'EFECTIVO')
        .reduce((suma, pago) => suma + (Number.isFinite(pago.monto) ? pago.monto : 0), 0) * 100,
    ) / 100,
  )

  const cambioMixto = $derived.by(() => {
    if (metodoPago !== 'MIXTO') return null
    if (pagoEfectivoMixto <= 0) return null
    if (efectivoRecibido === null || !Number.isFinite(efectivoRecibido)) return null
    return Math.round((efectivoRecibido - pagoEfectivoMixto) * 100) / 100
  })

  function seleccionarMetodo(metodo: MetodoPago): void {
    metodoPago = metodo
    if (metodo === 'TARJETA' || metodo === 'TRANSFERENCIA') {
      efectivoRecibido = null
      pagosMixtos = []
    }
    if (metodo === 'EFECTIVO') {
      pagosMixtos = []
    }
    if (metodo === 'MIXTO' && pagosMixtos.length === 0) {
      pagosMixtos = [
        { metodoPago: 'EFECTIVO', monto: total },
        { metodoPago: 'TARJETA', monto: 0 },
      ]
    }
  }

  function actualizarPagoMixto(indice: number, campo: 'metodoPago' | 'monto', valor: string): void {
    pagosMixtos = pagosMixtos.map((pago, i) => {
      if (i !== indice) return pago
      if (campo === 'metodoPago') {
        return { ...pago, metodoPago: valor as PagoMixto['metodoPago'] }
      }
      const monto = Number.parseFloat(valor)
      return { ...pago, monto: Number.isNaN(monto) ? 0 : monto }
    })
  }

  function agregarPagoMixto(): void {
    pagosMixtos = [...pagosMixtos, { metodoPago: 'EFECTIVO', monto: 0 }]
  }

  function quitarPagoMixto(indice: number): void {
    pagosMixtos = pagosMixtos.filter((_, i) => i !== indice)
  }
</script>

{#if abierto}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <button
      type="button"
      class="absolute inset-0 bg-black/45"
      aria-label="Cerrar modal de cobro"
      onclick={alCerrar}
    ></button>

    <div class="relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
      <div class="flex items-center justify-between border-b px-5 py-4">
        <div>
          <h2 class="text-lg font-semibold">Cobrar venta</h2>
          <p class="text-sm text-muted-foreground">Selecciona el método de pago y confirma la venta.</p>
        </div>
        <button
          type="button"
          class="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
          onclick={alCerrar}
          aria-label="Cerrar"
        >
          <X size={18} />
        </button>
      </div>

      <div class="overflow-auto px-5 py-4">
        <div class="rounded-2xl bg-primary px-4 py-4 text-primary-foreground">
          <p class="text-sm opacity-80">Total a cobrar</p>
          <p class="mt-1 text-3xl font-bold tabular-nums">Q {total.toFixed(2)}</p>
        </div>

        <div class="mt-4">
          <p class="mb-2 text-sm font-medium">Método de pago</p>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button type="button" class={`rounded-xl border px-3 py-3 text-sm font-medium transition ${metodoPago === 'EFECTIVO' ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-accent'}`} onclick={() => seleccionarMetodo('EFECTIVO')}>
              <Banknote size={18} class="mx-auto mb-1" /> Efectivo
            </button>
            <button type="button" class={`rounded-xl border px-3 py-3 text-sm font-medium transition ${metodoPago === 'TARJETA' ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-accent'}`} onclick={() => seleccionarMetodo('TARJETA')}>
              <CreditCard size={18} class="mx-auto mb-1" /> Tarjeta
            </button>
            <button type="button" class={`rounded-xl border px-3 py-3 text-sm font-medium transition ${metodoPago === 'TRANSFERENCIA' ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-accent'}`} onclick={() => seleccionarMetodo('TRANSFERENCIA')}>
              <Smartphone size={18} class="mx-auto mb-1" /> Transferencia
            </button>
            <button type="button" class={`rounded-xl border px-3 py-3 text-sm font-medium transition ${metodoPago === 'MIXTO' ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-accent'}`} onclick={() => seleccionarMetodo('MIXTO')}>
              <WalletCards size={18} class="mx-auto mb-1" /> Mixto
            </button>
          </div>
        </div>

        {#if metodoPago === 'EFECTIVO'}
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <label class="block text-sm">
              <span class="mb-1 block font-medium">Efectivo recibido</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputmode="decimal"
                class="w-full rounded-xl border bg-background px-4 py-3 text-lg outline-none ring-ring focus-visible:ring-2"
                value={efectivoRecibido ?? ''}
                oninput={(evento) => {
                  const valor = Number.parseFloat(evento.currentTarget.value)
                  efectivoRecibido = Number.isNaN(valor) ? null : valor
                }}
                placeholder="0.00"
              />
            </label>
            <div class="rounded-xl border bg-muted/40 px-4 py-3">
              <p class="text-sm text-muted-foreground">Cambio</p>
              <p class={`mt-1 text-2xl font-semibold tabular-nums ${(cambio ?? 0) < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                Q {(cambio ?? 0).toFixed(2)}
              </p>
            </div>
          </div>
        {/if}

        {#if metodoPago === 'MIXTO'}
          <div class="mt-4 space-y-3">
            <div class="flex items-center justify-between gap-3">
              <p class="text-sm font-medium">Pagos</p>
              <button type="button" class="rounded-lg border px-3 py-2 text-sm hover:bg-accent" onclick={agregarPagoMixto}>Agregar pago</button>
            </div>

            {#each pagosMixtos as pago, indice (indice)}
              <div class="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_auto]">
                <label class="block text-sm">
                  <span class="mb-1 block text-muted-foreground">Método</span>
                  <select
                    class="w-full rounded-lg border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2"
                    value={pago.metodoPago}
                    onchange={(evento) => actualizarPagoMixto(indice, 'metodoPago', evento.currentTarget.value)}
                  >
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="TRANSFERENCIA">Transferencia</option>
                  </select>
                </label>
                <label class="block text-sm">
                  <span class="mb-1 block text-muted-foreground">Monto</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    inputmode="decimal"
                    class="w-full rounded-lg border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2"
                    value={pago.monto}
                    oninput={(evento) => actualizarPagoMixto(indice, 'monto', evento.currentTarget.value)}
                  />
                </label>
                <div class="flex items-end">
                  <button type="button" class="rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onclick={() => quitarPagoMixto(indice)} disabled={pagosMixtos.length <= 1}>
                    Quitar
                  </button>
                </div>
              </div>
            {/each}

            {#if pagoEfectivoMixto > 0}
              <label class="block text-sm">
                <span class="mb-1 block font-medium">Efectivo recibido (para parte en efectivo)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputmode="decimal"
                  class="w-full rounded-xl border bg-background px-4 py-3 outline-none ring-ring focus-visible:ring-2"
                  value={efectivoRecibido ?? ''}
                  oninput={(evento) => {
                    const valor = Number.parseFloat(evento.currentTarget.value)
                    efectivoRecibido = Number.isNaN(valor) ? null : valor
                  }}
                  placeholder="0.00"
                />
              </label>
            {/if}

            <div class="grid gap-3 sm:grid-cols-3">
              <div class="rounded-xl border bg-muted/40 px-4 py-3">
                <p class="text-sm text-muted-foreground">Suma pagos</p>
                <p class={`mt-1 text-xl font-semibold tabular-nums ${Math.abs(totalMixto - total) > 0.001 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>Q {totalMixto.toFixed(2)}</p>
              </div>
              <div class="rounded-xl border bg-muted/40 px-4 py-3">
                <p class="text-sm text-muted-foreground">Efectivo en mixto</p>
                <p class="mt-1 text-xl font-semibold tabular-nums">Q {pagoEfectivoMixto.toFixed(2)}</p>
              </div>
              <div class="rounded-xl border bg-muted/40 px-4 py-3">
                <p class="text-sm text-muted-foreground">Cambio</p>
                <p class="mt-1 text-xl font-semibold tabular-nums">Q {(cambioMixto ?? 0).toFixed(2)}</p>
              </div>
            </div>
          </div>
        {/if}

        {#if metodoPago === 'TARJETA' || metodoPago === 'TRANSFERENCIA'}
          <p class="mt-4 rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            No se requiere efectivo recibido para este método.
          </p>
        {/if}
      </div>

      <div class="flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:justify-end">
        <button type="button" class="rounded-xl border px-4 py-3 text-sm font-medium hover:bg-accent" onclick={alCerrar} disabled={procesando}>
          Cancelar
        </button>
        <button
          type="button"
          class="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          onclick={alConfirmar}
          disabled={procesando || total <= 0}
        >
          {procesando ? 'Procesando...' : 'Confirmar venta'}
        </button>
      </div>
    </div>
  </div>
{/if}
