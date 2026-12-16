<script lang="ts">
  import UserRound from 'lucide-svelte/icons/user-round'
  import X from 'lucide-svelte/icons/x'
  import { formatearTextoVisible } from '#lib/texto.js'

  type Cliente = {
    id: string
    nombre: string
    cedula: string | null
    telefono: string | null
    direccion: string | null
  }

  let {
    clientes = [],
    clienteId = $bindable<string | null>(null),
    nitReceptor = $bindable(''),
    nombreReceptor = $bindable(''),
    direccionReceptor = $bindable(''),
  }: {
    clientes?: Cliente[]
    clienteId?: string | null
    nitReceptor?: string
    nombreReceptor?: string
    direccionReceptor?: string
  } = $props()

  let busqueda = $state('')

  const clientesFiltrados = $derived.by(() => {
    const termino = busqueda.trim().toLowerCase()
    if (!termino) return clientes.slice(0, 8)
    return clientes
      .filter((cliente) => {
        const texto = `${cliente.nombre} ${cliente.cedula ?? ''} ${cliente.telefono ?? ''}`.toLowerCase()
        return texto.includes(termino)
      })
      .slice(0, 8)
  })

  const clienteSeleccionado = $derived(clientes.find((cliente) => cliente.id === clienteId) ?? null)

  function seleccionarCliente(cliente: Cliente): void {
    clienteId = cliente.id
    if (!nombreReceptor.trim()) nombreReceptor = formatearTextoVisible(cliente.nombre)
    if (!nitReceptor.trim() && cliente.cedula) nitReceptor = cliente.cedula
    if (!direccionReceptor.trim() && cliente.direccion) direccionReceptor = formatearTextoVisible(cliente.direccion)
    busqueda = ''
  }

  function limpiarCliente(): void {
    clienteId = null
  }
</script>

<section class="space-y-3">
  <p class="text-xs text-muted-foreground">Opcional. Si no eliges cliente, la venta queda como consumidor final.</p>

  {#if clienteSeleccionado}
    <div class="mb-3 flex items-center justify-between gap-3 rounded-xl border bg-accent/30 px-3 py-2">
      <div class="min-w-0">
        <p class="truncate text-sm font-medium">{formatearTextoVisible(clienteSeleccionado.nombre)}</p>
        <p class="truncate text-xs text-muted-foreground">
          {clienteSeleccionado.cedula ?? 'Sin NIT/cédula'}
          {#if clienteSeleccionado.telefono}
            · {clienteSeleccionado.telefono}
          {/if}
        </p>
      </div>
      <button type="button" class="rounded-lg p-2 text-muted-foreground hover:bg-background hover:text-foreground" onclick={limpiarCliente} aria-label="Quitar cliente">
        <X size={16} />
      </button>
    </div>
  {:else}
    <label class="block text-sm">
      <span class="mb-1 block text-muted-foreground">Buscar cliente</span>
      <input
        type="search"
        class="w-full rounded-xl border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2"
        placeholder="Nombre, cédula o teléfono..."
        bind:value={busqueda}
      />
    </label>

    {#if busqueda.trim() !== '' || clientes.length > 0}
      <div class="mt-2 max-h-40 overflow-auto rounded-xl border">
        {#if clientesFiltrados.length === 0}
          <p class="px-3 py-2 text-sm text-muted-foreground">No se encontraron clientes.</p>
        {:else}
          {#each clientesFiltrados as cliente (cliente.id)}
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition hover:bg-accent"
              onclick={() => seleccionarCliente(cliente)}
            >
              <span class="min-w-0">
                <span class="block truncate font-medium">{formatearTextoVisible(cliente.nombre)}</span>
                <span class="block truncate text-xs text-muted-foreground">{cliente.cedula ?? 'Sin NIT/cédula'}</span>
              </span>
              <span class="text-xs text-muted-foreground">Seleccionar</span>
            </button>
          {/each}
        {/if}
      </div>
    {/if}
  {/if}

  <div class="mt-4 grid gap-3 sm:grid-cols-3">
    <label class="block text-sm">
      <span class="mb-1 block text-muted-foreground">NIT receptor</span>
      <input type="text" class="w-full rounded-xl border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2" bind:value={nitReceptor} placeholder="CF / NIT" />
    </label>
    <label class="block text-sm">
      <span class="mb-1 block text-muted-foreground">Nombre receptor</span>
      <input type="text" class="w-full rounded-xl border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2" bind:value={nombreReceptor} placeholder="Nombre para comprobante" />
    </label>
    <label class="block text-sm sm:col-span-1">
      <span class="mb-1 block text-muted-foreground">Dirección receptor</span>
      <input type="text" class="w-full rounded-xl border bg-background px-3 py-2 outline-none ring-ring focus-visible:ring-2" bind:value={direccionReceptor} placeholder="Ciudad" />
    </label>
  </div>
</section>
