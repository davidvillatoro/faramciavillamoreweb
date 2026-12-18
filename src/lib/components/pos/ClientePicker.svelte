<script lang="ts">
  import Search from 'lucide-svelte/icons/search';
  import UserRound from 'lucide-svelte/icons/user-round';
  import X from 'lucide-svelte/icons/x';
  import { formatearTextoVisible } from '#lib/texto.js';

  type Cliente = {
    id: string;
    nombre: string;
    cedula: string | null;
    telefono: string | null;
    direccion: string | null;
  };

  let {
    clientes = [],
    clienteId = $bindable<string | null>(null),
    nitReceptor = $bindable(''),
    nombreReceptor = $bindable(''),
    direccionReceptor = $bindable(''),
  }: {
    clientes?: Cliente[];
    clienteId?: string | null;
    nitReceptor?: string;
    nombreReceptor?: string;
    direccionReceptor?: string;
  } = $props();

  let busqueda = $state('');

  const clientesFiltrados = $derived.by(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return clientes.slice(0, 8);
    return clientes
      .filter((cliente) => {
        const texto = `${cliente.nombre} ${cliente.cedula ?? ''} ${cliente.telefono ?? ''}`.toLowerCase();
        return texto.includes(termino);
      })
      .slice(0, 8);
  });

  const clienteSeleccionado = $derived(clientes.find((cliente) => cliente.id === clienteId) ?? null);

  function seleccionarCliente(cliente: Cliente): void {
    clienteId = cliente.id;
    if (!nombreReceptor.trim()) nombreReceptor = formatearTextoVisible(cliente.nombre);
    if (!nitReceptor.trim() && cliente.cedula) nitReceptor = cliente.cedula;
    if (!direccionReceptor.trim() && cliente.direccion)
      direccionReceptor = formatearTextoVisible(cliente.direccion);
    busqueda = '';
  }

  function limpiarCliente(): void {
    clienteId = null;
  }
</script>

<section class="space-y-5">
  {#if clienteSeleccionado}
    <div class="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-accent px-4 py-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <UserRound size={16} strokeWidth={2} />
        </span>
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-foreground">
            {formatearTextoVisible(clienteSeleccionado.nombre)}
          </p>
          <p class="truncate text-xs text-muted-foreground">
            {clienteSeleccionado.cedula ?? 'Sin NIT/cédula'}
            {#if clienteSeleccionado.telefono}
              · {clienteSeleccionado.telefono}
            {/if}
          </p>
        </div>
      </div>
      <button
        type="button"
        class="boton boton-fantasma boton-icono boton-sm shrink-0"
        onclick={limpiarCliente}
        aria-label="Quitar cliente"
        title="Quitar cliente"
      >
        <X size={16} strokeWidth={1.9} />
      </button>
    </div>
  {:else}
    <div>
      <label class="campo-etiqueta" for="buscar-cliente-pos">Buscar cliente</label>
      <div class="relative">
        <Search
          size={16}
          strokeWidth={1.8}
          class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="buscar-cliente-pos"
          type="search"
          class="campo pl-9"
          placeholder="Nombre, cédula o teléfono…"
          bind:value={busqueda}
        />
      </div>

      {#if busqueda.trim() !== '' || clientes.length > 0}
        <div class="mt-2 max-h-48 overflow-y-auto rounded-xl border border-border bg-card p-1">
          {#if clientesFiltrados.length === 0}
            <p class="px-3 py-3 text-sm text-muted-foreground">No se encontraron clientes.</p>
          {:else}
            {#each clientesFiltrados as cliente (cliente.id)}
              <button
                type="button"
                class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-120 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                onclick={() => seleccionarCliente(cliente)}
              >
                <span class="min-w-0">
                  <span class="block truncate font-medium text-foreground">
                    {formatearTextoVisible(cliente.nombre)}
                  </span>
                  <span class="block truncate text-xs text-muted-foreground">
                    {cliente.cedula ?? 'Sin NIT/cédula'}
                  </span>
                </span>
                <span class="shrink-0 text-xs font-medium text-primary">Seleccionar</span>
              </button>
            {/each}
          {/if}
        </div>
      {/if}
    </div>
  {/if}

  <div class="grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
    <div>
      <label class="campo-etiqueta" for="nit-receptor">NIT receptor</label>
      <input
        id="nit-receptor"
        type="text"
        class="campo"
        bind:value={nitReceptor}
        placeholder="CF / NIT"
      />
    </div>
    <div>
      <label class="campo-etiqueta" for="nombre-receptor">Nombre receptor</label>
      <input
        id="nombre-receptor"
        type="text"
        class="campo"
        bind:value={nombreReceptor}
        placeholder="Nombre para comprobante"
      />
    </div>
    <div>
      <label class="campo-etiqueta" for="direccion-receptor">Dirección receptor</label>
      <input
        id="direccion-receptor"
        type="text"
        class="campo"
        bind:value={direccionReceptor}
        placeholder="Ciudad"
      />
    </div>
  </div>
</section>
