<script lang="ts">
  import { untrack } from 'svelte'
  import Plus from 'lucide-svelte/icons/plus'
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import PresentacionEntradaCard from '#lib/components/PresentacionEntradaCard.svelte'
  import SelectorComponentes from '#lib/components/SelectorComponentes.svelte'
  import {
    crearLoteNuevoEstado,
    crearPresentacionEstado,
    type ErroresProductoCompleto,
    type PresentacionEstadoFormulario,
  } from '#lib/validacion/producto-completo.js'

  type CampoPresentacion =
    | 'tipoPresentacionId'
    | 'unidadMedidaId'
    | 'precioVenta'
    | 'precioCosto'
    | 'margenPorcentaje'
    | 'codigoBarras'
    | 'stockMinimo'

  type CampoLote =
    | 'numero'
    | 'fechaVencimiento'
    | 'cantidad'
    | 'precioCostoUnitario'
    | 'ubicacion'
    | 'ordenFefo'

  const erroresVacios: ErroresProductoCompleto = {
    producto: {},
    general: [],
    presentaciones: {},
  }

  let {
    errores = erroresVacios,
    error = '',
    categorias,
    laboratorios,
    tipos,
    unidades,
    componentes = [],
    modo = 'crear',
    productoInicial,
    presentacionesIniciales,
    componentesIniciales,
  }: {
    errores?: ErroresProductoCompleto
    error?: string
    categorias: { id: string; nombre: string }[]
    laboratorios: { id: string; nombre: string }[]
    tipos: { id: string; nombre: string }[]
    unidades: { id: string; nombre: string }[]
    componentes?: { id: string; nombre: string; activo?: boolean }[]
    modo?: 'crear' | 'editar'
    productoInicial?: {
      nombre: string
      descripcion: string | null
      codigo: string | null
      categoriaId: string | null
      laboratorioId: string | null
      requiereReceta: boolean
      controlEspecial: boolean
      esServicio: boolean
    }
    presentacionesIniciales?: PresentacionEstadoFormulario[]
    componentesIniciales?: string[]
  } = $props()

  let nombre = $state(untrack(() => productoInicial?.nombre ?? ''))
  let descripcion = $state(untrack(() => productoInicial?.descripcion ?? ''))
  let codigo = $state(untrack(() => productoInicial?.codigo ?? ''))
  let categoriaId = $state(untrack(() => productoInicial?.categoriaId ?? ''))
  let laboratorioId = $state(untrack(() => productoInicial?.laboratorioId ?? ''))
  let requiereReceta = $state(untrack(() => productoInicial?.requiereReceta ?? false))
  let controlEspecial = $state(untrack(() => productoInicial?.controlEspecial ?? false))
  let esServicio = $state(untrack(() => productoInicial?.esServicio ?? false))
  let componenteIds = $state<string[]>(
    untrack(() => [...(componentesIniciales ?? [])]),
  )
  let presentaciones = $state<PresentacionEstadoFormulario[]>(
    untrack(() =>
      modo === 'editar'
        ? (presentacionesIniciales ?? [])
        : [crearPresentacionEstado()],
    ),
  )

  const clasesCampo =
    'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2'

  function agregarPresentacion(): void {
    presentaciones.push(crearPresentacionEstado())
  }

  function quitarPresentacion(indice: number): void {
    presentaciones.splice(indice, 1)
  }

  function cambiarPresentacion(
    indice: number,
    campo: CampoPresentacion,
    valor: string,
  ): void {
    presentaciones[indice][campo] = valor
  }

  function agregarLote(indice: number): void {
    presentaciones[indice].lotesNuevos.push(crearLoteNuevoEstado())
  }

  function quitarLote(indice: number, indiceLote: number): void {
    presentaciones[indice].lotesNuevos.splice(indiceLote, 1)
  }

  function cambiarLote(
    indice: number,
    indiceLote: number,
    campo: CampoLote,
    valor: string,
  ): void {
    presentaciones[indice].lotesNuevos[indiceLote][campo] = valor
  }
</script>

<div class="space-y-5">
  {#if error || errores.general.length > 0}
    <div
      class="space-y-1 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
      role="alert"
    >
      {#if error}
        <p>{error}</p>
      {/if}
      {#each errores.general as mensaje (mensaje)}
        <p>{mensaje}</p>
      {/each}
    </div>
  {/if}

  <section class="space-y-3">
    <h3 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Producto</h3>

    <div class="grid gap-4 sm:grid-cols-2">
      <CampoTexto
        etiqueta="Nombre"
        nombre="nombre"
        bind:valor={nombre}
        requerido
        maxlength={100}
        placeholder="Ej. Amoxicilina 500mg"
        error={errores.producto.nombre ?? ''}
      />
      <CampoTexto
        etiqueta="Código"
        nombre="codigo"
        bind:valor={codigo}
        maxlength={50}
        placeholder="Ej. AMP-500"
        error={errores.producto.codigo ?? ''}
      />
      <div class="sm:col-span-2">
        <CampoTexto
          etiqueta="Descripción"
          nombre="descripcion"
          tipo="textarea"
          filas={2}
          bind:valor={descripcion}
          placeholder="Descripción opcional"
        />
      </div>

      <div class="space-y-1.5">
        <label class="text-sm font-medium" for="categoriaId">Categoría</label>
        <select id="categoriaId" name="categoriaId" bind:value={categoriaId} class={clasesCampo}>
          <option value="">Sin categoría</option>
          {#each categorias as categoria (categoria.id)}
            <option value={categoria.id}>{categoria.nombre}</option>
          {/each}
        </select>
      </div>

      <div class="space-y-1.5">
        <label class="text-sm font-medium" for="laboratorioId">Laboratorio</label>
        <select id="laboratorioId" name="laboratorioId" bind:value={laboratorioId} class={clasesCampo}>
          <option value="">Sin laboratorio</option>
          {#each laboratorios as laboratorio (laboratorio.id)}
            <option value={laboratorio.id}>{laboratorio.nombre}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="flex flex-wrap gap-4 rounded-lg border p-3">
      <label class="flex items-center gap-2 text-sm">
        <input type="checkbox" name="requiereReceta" value="true" bind:checked={requiereReceta} />
        Requiere receta
      </label>
      <label class="flex items-center gap-2 text-sm">
        <input type="checkbox" name="controlEspecial" value="true" bind:checked={controlEspecial} />
        Control especial
      </label>
      <label class="flex items-center gap-2 text-sm">
        <input type="checkbox" name="esServicio" value="true" bind:checked={esServicio} />
        Servicio
      </label>
    </div>
  </section>

  <section class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Presentaciones y lotes
      </h3>
      <button
        type="button"
        onclick={agregarPresentacion}
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:bg-accent"
      >
        <Plus size={13} strokeWidth={1.8} />
        Agregar presentación
      </button>
    </div>

    <input type="hidden" name="presentacionCount" value={presentaciones.length} />

    <div class="space-y-4">
      {#each presentaciones as presentacion, indice (presentacion.clave)}
        <PresentacionEntradaCard
          {presentacion}
          {indice}
          {tipos}
          {unidades}
          errores={errores.presentaciones[indice]}
          deshabilitarLotes={esServicio}
          puedeQuitar={true}
          alQuitar={() => quitarPresentacion(indice)}
          alCambiar={(campo, valor) => cambiarPresentacion(indice, campo, valor)}
          alAgregarLote={() => agregarLote(indice)}
          alQuitarLote={(indiceLote) => quitarLote(indice, indiceLote)}
          alCambiarLote={(indiceLote, campo, valor) =>
            cambiarLote(indice, indiceLote, campo, valor)}
        />
      {/each}
    </div>
  </section>

  <section class="space-y-3">
    <h3 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Componentes</h3>

    {#each componenteIds as id (id)}
      <input type="hidden" name="componenteIds" value={id} />
    {/each}

    <SelectorComponentes
      {componentes}
      seleccionados={componenteIds}
      alCambiar={(ids) => (componenteIds = ids)}
    />
  </section>
</div>
