<script lang="ts">
  import CampoTexto from '#lib/components/CampoTexto.svelte'
  import type { DatosProducto } from '#lib/validacion/producto.js'

  let {
    datos,
    errores,
    categorias,
    laboratorios,
  }: {
    datos: DatosProducto
    errores?: Partial<Record<keyof DatosProducto, string>>
    categorias: { id: string; nombre: string }[]
    laboratorios: { id: string; nombre: string }[]
  } = $props()
</script>

<div class="space-y-4">
  <CampoTexto
    etiqueta="Nombre"
    nombre="nombre"
    bind:valor={datos.nombre}
    requerido
    maxlength={100}
    placeholder="Ej. Amoxicilina 500mg"
    ayuda="Entre 2 y 100 caracteres."
    error={errores?.nombre}
  />
  <CampoTexto
    etiqueta="Descripción"
    nombre="descripcion"
    tipo="textarea"
    filas={2}
    bind:valor={datos.descripcion}
    placeholder="Descripción opcional"
  />
  <CampoTexto
    etiqueta="Código"
    nombre="codigo"
    bind:valor={datos.codigo}
    maxlength={50}
    placeholder="Ej. AMP-500"
    ayuda="Máximo 50 caracteres."
    error={errores?.codigo}
  />

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="categoriaId">Categoría</label>
    <select
      id="categoriaId"
      name="categoriaId"
      value={datos.categoriaId}
      onchange={(evento) => (datos.categoriaId = evento.currentTarget.value || '')}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    >
      <option value="">Sin categoría</option>
      {#each categorias as categoria (categoria.id)}
        <option value={categoria.id}>{categoria.nombre}</option>
      {/each}
    </select>
  </div>

  <div class="space-y-1.5">
    <label class="text-sm font-medium" for="laboratorioId">Laboratorio</label>
    <select
      id="laboratorioId"
      name="laboratorioId"
      value={datos.laboratorioId}
      onchange={(evento) => (datos.laboratorioId = evento.currentTarget.value || '')}
      class="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none ring-ring transition focus-visible:ring-2"
    >
      <option value="">Sin laboratorio</option>
      {#each laboratorios as laboratorio (laboratorio.id)}
        <option value={laboratorio.id}>{laboratorio.nombre}</option>
      {/each}
    </select>
  </div>

  <div class="space-y-2 rounded-lg border p-3">
    <p class="text-sm font-medium">Flags</p>
    <label class="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name="requiereReceta"
        value="true"
        checked={datos.requiereReceta}
        onchange={(evento) => (datos.requiereReceta = evento.currentTarget.checked)}
      />
      Requiere receta
    </label>
    <label class="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name="controlEspecial"
        value="true"
        checked={datos.controlEspecial}
        onchange={(evento) => (datos.controlEspecial = evento.currentTarget.checked)}
      />
      Control especial
    </label>
    <label class="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name="esServicio"
        value="true"
        checked={datos.esServicio}
        onchange={(evento) => (datos.esServicio = evento.currentTarget.checked)}
      />
      Servicio
    </label>
  </div>
</div>
