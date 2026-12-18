<script lang="ts">
  import Banknote from 'lucide-svelte/icons/banknote';
  import CreditCard from 'lucide-svelte/icons/credit-card';
  import Plus from 'lucide-svelte/icons/plus';
  import Smartphone from 'lucide-svelte/icons/smartphone';
  import Trash2 from 'lucide-svelte/icons/trash-2';
  import WalletCards from 'lucide-svelte/icons/wallet-cards';
  import ModalBase from '#lib/components/ModalBase.svelte';

  type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'MIXTO';
  type PagoMixto = { metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'; monto: number };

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
    abierto?: boolean;
    total?: number;
    procesando?: boolean;
    metodoPago?: MetodoPago;
    efectivoRecibido?: number | null;
    pagosMixtos?: PagoMixto[];
    alCerrar: () => void;
    alConfirmar: () => void;
  } = $props();

  const metodos: {
    valor: MetodoPago;
    etiqueta: string;
    icono: typeof Banknote;
  }[] = [
    { valor: 'EFECTIVO', etiqueta: 'Efectivo', icono: Banknote },
    { valor: 'TARJETA', etiqueta: 'Tarjeta', icono: CreditCard },
    { valor: 'TRANSFERENCIA', etiqueta: 'Transferencia', icono: Smartphone },
    { valor: 'MIXTO', etiqueta: 'Mixto', icono: WalletCards },
  ];

  const cambio = $derived.by(() => {
    if (metodoPago !== 'EFECTIVO') return null;
    if (efectivoRecibido === null || !Number.isFinite(efectivoRecibido)) return null;
    return Math.round((efectivoRecibido - total) * 100) / 100;
  });

  const totalMixto = $derived(
    Math.round(
      pagosMixtos.reduce(
        (suma, pago) => suma + (Number.isFinite(pago.monto) ? pago.monto : 0),
        0,
      ) * 100,
    ) / 100,
  );

  const pagoEfectivoMixto = $derived(
    Math.round(
      pagosMixtos
        .filter((pago) => pago.metodoPago === 'EFECTIVO')
        .reduce((suma, pago) => suma + (Number.isFinite(pago.monto) ? pago.monto : 0), 0) * 100,
    ) / 100,
  );

  const cambioMixto = $derived.by(() => {
    if (metodoPago !== 'MIXTO') return null;
    if (pagoEfectivoMixto <= 0) return null;
    if (efectivoRecibido === null || !Number.isFinite(efectivoRecibido)) return null;
    return Math.round((efectivoRecibido - pagoEfectivoMixto) * 100) / 100;
  });

  function seleccionarMetodo(metodo: MetodoPago): void {
    metodoPago = metodo;
    if (metodo === 'TARJETA' || metodo === 'TRANSFERENCIA') {
      efectivoRecibido = null;
      pagosMixtos = [];
    }
    if (metodo === 'EFECTIVO') {
      pagosMixtos = [];
    }
    if (metodo === 'MIXTO' && pagosMixtos.length === 0) {
      pagosMixtos = [
        { metodoPago: 'EFECTIVO', monto: total },
        { metodoPago: 'TARJETA', monto: 0 },
      ];
    }
  }

  function actualizarPagoMixto(indice: number, campo: 'metodoPago' | 'monto', valor: string): void {
    pagosMixtos = pagosMixtos.map((pago, i) => {
      if (i !== indice) return pago;
      if (campo === 'metodoPago') {
        return { ...pago, metodoPago: valor as PagoMixto['metodoPago'] };
      }
      const monto = Number.parseFloat(valor);
      return { ...pago, monto: Number.isNaN(monto) ? 0 : monto };
    });
  }

  function agregarPagoMixto(): void {
    pagosMixtos = [...pagosMixtos, { metodoPago: 'EFECTIVO', monto: 0 }];
  }

  function quitarPagoMixto(indice: number): void {
    pagosMixtos = pagosMixtos.filter((_, i) => i !== indice);
  }
</script>

{#snippet pieCobro()}
  <button
    type="button"
    class="boton boton-secundario"
    onclick={alCerrar}
    disabled={procesando}
  >
    Cancelar
  </button>
  <button
    type="button"
    class="boton boton-primario"
    onclick={alConfirmar}
    disabled={procesando || total <= 0}
  >
    {procesando ? 'Procesando…' : 'Confirmar venta'}
  </button>
{/snippet}

<ModalBase
  abierto={abierto}
  titulo="Cobrar venta"
  descripcion="Selecciona el método de pago y confirma la venta."
  ancho="mediano"
  cerrable={!procesando}
  {alCerrar}
  pie={pieCobro}
>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-primary/20 bg-accent px-5 py-4">
      <div>
        <p class="text-xs font-semibold tracking-[0.08em] text-accent-foreground/80 uppercase">
          Total a cobrar
        </p>
        <p class="mt-1 text-[2rem] leading-none font-semibold tracking-[-0.03em] text-accent-foreground tabular-nums">
          Q {total.toFixed(2)}
        </p>
      </div>
      <p class="text-xs text-accent-foreground/80">Moneda: Quetzal (GTQ)</p>
    </div>

    <div>
      <p class="mb-2 text-sm font-semibold text-foreground">Método de pago</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each metodos as metodo (metodo.valor)}
          {@const Icono = metodo.icono}
          {@const activo = metodoPago === metodo.valor}
          <button
            type="button"
            aria-pressed={activo}
            class="flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-[0.8125rem] font-medium transition-[border-color,background-color,color,box-shadow] duration-140 {activo
              ? 'border-primary bg-accent text-accent-foreground shadow-[inset_0_0_0_1px_var(--primary)]'
              : 'border-border bg-card text-muted-foreground hover:border-input hover:bg-muted hover:text-foreground'}"
            onclick={() => seleccionarMetodo(metodo.valor)}
          >
            <Icono size={18} strokeWidth={1.9} />
            {metodo.etiqueta}
          </button>
        {/each}
      </div>
    </div>

    {#if metodoPago === 'EFECTIVO'}
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="campo-etiqueta" for="efectivo-recibido">Efectivo recibido</label>
          <input
            id="efectivo-recibido"
            data-autofocus
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            class="campo h-12 text-base font-semibold tabular-nums"
            value={efectivoRecibido ?? ''}
            oninput={(evento) => {
              const valor = Number.parseFloat(evento.currentTarget.value);
              efectivoRecibido = Number.isNaN(valor) ? null : valor;
            }}
            placeholder="0.00"
          />
        </div>
        <div class="rounded-xl border border-border bg-muted/50 px-4 py-3">
          <p class="text-xs font-medium text-muted-foreground">Cambio</p>
          <p
            class="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums {(cambio ?? 0) < 0
              ? 'text-destructive'
              : 'text-success-text'}"
          >
            Q {(cambio ?? 0).toFixed(2)}
          </p>
          {#if cambio !== null && cambio < 0}
            <p class="mt-1 text-xs text-destructive">El efectivo recibido es menor al total.</p>
          {:else if cambio !== null}
            <p class="mt-1 text-xs text-muted-foreground">A devolver al cliente.</p>
          {/if}
        </div>
      </div>
    {/if}

    {#if metodoPago === 'MIXTO'}
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <p class="text-sm font-semibold text-foreground">Pagos combinados</p>
          <button type="button" class="boton boton-secundario boton-sm" onclick={agregarPagoMixto}>
            <Plus size={14} strokeWidth={2} />
            Agregar pago
          </button>
        </div>

        {#each pagosMixtos as pago, indice (indice)}
          <div class="grid gap-2 rounded-xl border border-border bg-muted/30 p-3 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label class="campo-etiqueta" for={`metodo-mixto-${indice}`}>Método</label>
              <select
                id={`metodo-mixto-${indice}`}
                class="campo"
                value={pago.metodoPago}
                onchange={(evento) =>
                  actualizarPagoMixto(indice, 'metodoPago', evento.currentTarget.value)}
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>
            </div>
            <div>
              <label class="campo-etiqueta" for={`monto-mixto-${indice}`}>Monto</label>
              <input
                id={`monto-mixto-${indice}`}
                type="number"
                min="0"
                step="0.01"
                inputmode="decimal"
                class="campo tabular-nums"
                value={pago.monto}
                oninput={(evento) => actualizarPagoMixto(indice, 'monto', evento.currentTarget.value)}
              />
            </div>
            <div class="flex items-end">
              <button
                type="button"
                class="boton boton-peligro-suave boton-icono"
                aria-label={`Quitar pago ${indice + 1}`}
                title="Quitar pago"
                onclick={() => quitarPagoMixto(indice)}
                disabled={pagosMixtos.length <= 1}
              >
                <Trash2 size={16} strokeWidth={1.9} />
              </button>
            </div>
          </div>
        {/each}

        {#if pagoEfectivoMixto > 0}
          <div>
            <label class="campo-etiqueta" for="efectivo-mixto">
              Efectivo recibido (parte en efectivo)
            </label>
            <input
              id="efectivo-mixto"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              class="campo h-11 text-base font-semibold tabular-nums"
              value={efectivoRecibido ?? ''}
              oninput={(evento) => {
                const valor = Number.parseFloat(evento.currentTarget.value);
                efectivoRecibido = Number.isNaN(valor) ? null : valor;
              }}
              placeholder="0.00"
            />
          </div>
        {/if}

        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-xl border border-border bg-muted/50 px-4 py-3">
            <p class="text-xs font-medium text-muted-foreground">Suma de pagos</p>
            <p
              class="mt-1.5 text-xl font-semibold tabular-nums {Math.abs(totalMixto - total) > 0.001
                ? 'text-destructive'
                : 'text-success-text'}"
            >
              Q {totalMixto.toFixed(2)}
            </p>
          </div>
          <div class="rounded-xl border border-border bg-muted/50 px-4 py-3">
            <p class="text-xs font-medium text-muted-foreground">Efectivo en mixto</p>
            <p class="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
              Q {pagoEfectivoMixto.toFixed(2)}
            </p>
          </div>
          <div class="rounded-xl border border-border bg-muted/50 px-4 py-3">
            <p class="text-xs font-medium text-muted-foreground">Cambio</p>
            <p class="mt-1.5 text-xl font-semibold text-foreground tabular-nums">
              Q {(cambioMixto ?? 0).toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    {/if}

    {#if metodoPago === 'TARJETA' || metodoPago === 'TRANSFERENCIA'}
      <p class="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        No se requiere efectivo recibido para este método de pago.
      </p>
    {/if}
  </div>
</ModalBase>
