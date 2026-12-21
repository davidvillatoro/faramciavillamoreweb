<script lang="ts">
  import ShieldCheck from 'lucide-svelte/icons/shield-check';
  import Boxes from 'lucide-svelte/icons/boxes';
  import Receipt from 'lucide-svelte/icons/receipt';
  import OndaFarmacia from './OndaFarmacia.svelte';
  import FormularioLogin from './FormularioLogin.svelte';

  type DatosFormulario = { error?: string; email?: string } | null | undefined;

  let { form }: { form?: DatosFormulario } = $props();

  const caracteristicas = [
    { icono: Receipt, texto: 'Ventas y recibos en segundos' },
    { icono: Boxes, texto: 'Control de lotes y vencimientos' },
    { icono: ShieldCheck, texto: 'Acceso seguro por rol' },
  ];
</script>

<div
  class="grid w-full max-w-[960px] overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-[var(--shadow-modal)] lg:grid-cols-[1.05fr_1fr]"
>
  <div class="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-9 text-sidebar-foreground lg:flex">
    <div
      class="pointer-events-none absolute inset-0 opacity-90"
      aria-hidden="true"
      style="background:
        radial-gradient(ellipse 70% 55% at 0% 0%, rgba(20, 184, 166, 0.22), transparent 70%),
        radial-gradient(ellipse 60% 50% at 100% 100%, rgba(16, 185, 129, 0.12), transparent 70%);"
    ></div>

    <div class="relative flex items-center gap-3">
      <img
        src="/logo/villamore.svg"
        alt="Logo VillaMore"
        class="h-11 w-11 rounded-xl object-contain ring-1 ring-white/15"
        width="44"
        height="44"
      />
      <span class="flex flex-col leading-tight">
        <span class="text-lg font-semibold tracking-[-0.02em] text-white">VillaMore</span>
        <span class="mt-0.5 text-[0.625rem] font-semibold tracking-[0.2em] text-sidebar-muted uppercase">
          Farmacia
        </span>
      </span>
    </div>

    <div class="relative flex flex-col items-start gap-5 py-8">
      <span class="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[0.6875rem] font-semibold tracking-[0.1em] text-teal-200 uppercase">
        Sistema de gestión
      </span>
      <h2 class="max-w-[15ch] text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
        Cuidamos de ti, siempre cerca.
      </h2>
      <div class="w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-2">
        <OndaFarmacia />
      </div>
      <ul class="space-y-2.5">
        {#each caracteristicas as caracteristica (caracteristica.texto)}
          {@const Icono = caracteristica.icono}
          <li class="flex items-center gap-2.5 text-[0.8125rem] text-sidebar-foreground/90">
            <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-teal-300">
              <Icono size={15} strokeWidth={1.9} />
            </span>
            {caracteristica.texto}
          </li>
        {/each}
      </ul>
    </div>

    <p class="relative text-xs text-sidebar-muted">Acceso exclusivo para personal autorizado.</p>
  </div>

  <div class="flex flex-col justify-center p-7 sm:p-10">
    <div class="mb-8 flex items-center gap-3 lg:hidden">
      <img
        src="/logo/villamore.svg"
        alt="Logo VillaMore"
        class="h-10 w-10 rounded-xl object-contain ring-1 ring-border"
        width="40"
        height="40"
      />
      <span class="flex flex-col leading-tight">
        <span class="text-base font-semibold tracking-[-0.02em] text-foreground">VillaMore</span>
        <span class="mt-0.5 text-[0.625rem] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
          Farmacia
        </span>
      </span>
    </div>

    <p class="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Bienvenido</p>
    <h1 class="mt-2 text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] text-foreground">
      Iniciar sesión
    </h1>
    <p class="mt-2 text-sm leading-6 text-muted-foreground">
      Ingresa tus credenciales para acceder al sistema.
    </p>

    <div class="mt-8">
      <FormularioLogin {form} />
    </div>
  </div>
</div>
