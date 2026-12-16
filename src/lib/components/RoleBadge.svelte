<script lang="ts">
  let { rol }: { rol: 'ADMIN' | 'CAJERO' | 'FARMACEUTICO' } = $props()

  const estilos: Record<string, string> = {
    ADMIN: 'bg-violet-100 text-violet-800 border-violet-200',
    CAJERO: 'bg-sky-100 text-sky-800 border-sky-200',
    FARMACEUTICO: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  }

  const etiquetas: Record<string, string> = {
    ADMIN: 'Administrador',
    CAJERO: 'Cajero',
    FARMACEUTICO: 'Farmacéutico',
  }
</script>

<span class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estilos[rol] ?? 'bg-gray-100 text-gray-700 border-gray-200'}`}>
  {etiquetas[rol] ?? rol}
</span>
