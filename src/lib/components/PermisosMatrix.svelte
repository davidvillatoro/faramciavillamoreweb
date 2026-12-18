<script lang="ts">
  type Rol = 'ADMIN' | 'FARMACEUTICO' | 'CAJERO'

  type FilaPermiso = {
    permiso: string
    etiqueta: string
    roles: Record<Rol, boolean>
  }

  const filas: FilaPermiso[] = [
    { permiso: 'inicio.ver', etiqueta: 'Inicio: ver', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'catalogos.ver', etiqueta: 'Catálogos: ver', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'catalogos.modificar', etiqueta: 'Catálogos: modificar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'productos.ver', etiqueta: 'Productos: ver', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'productos.modificar', etiqueta: 'Productos: modificar', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: false } },
    { permiso: 'solicitudes.ver', etiqueta: 'Solicitudes: ver y registrar', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'solicitudes.modificar', etiqueta: 'Solicitudes: cambiar estado, editar y eliminar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'inventario.ver', etiqueta: 'Inventario: ver', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'inventario.modificar', etiqueta: 'Inventario: modificar', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: false } },
    { permiso: 'pos.vender', etiqueta: 'POS: vender', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'pos.descuento', etiqueta: 'POS: aplicar descuento', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: false } },
    { permiso: 'pos.editarPrecio', etiqueta: 'POS: editar precio', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: false } },
    { permiso: 'ventas.ver', etiqueta: 'Ventas: ver (no admin: solo propias, día actual)', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'ventas.anular', etiqueta: 'Ventas: anular', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: false } },
    { permiso: 'ventas.reimprimir', etiqueta: 'Ventas: reimprimir', roles: { ADMIN: true, FARMACEUTICO: true, CAJERO: true } },
    { permiso: 'reportes.ver', etiqueta: 'Reportes: ver', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'reportes.exportar', etiqueta: 'Reportes: exportar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'usuarios.ver', etiqueta: 'Usuarios: ver', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'usuarios.modificar', etiqueta: 'Usuarios: modificar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'configuracion.ver', etiqueta: 'Configuración: ver', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'configuracion.modificar', etiqueta: 'Configuración: modificar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'fel.ver', etiqueta: 'FEL: ver', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
    { permiso: 'fel.modificar', etiqueta: 'FEL: modificar', roles: { ADMIN: true, FARMACEUTICO: false, CAJERO: false } },
  ]

  function marca(valor: boolean): string {
    return valor ? 'Sí' : 'No'
  }

  function clase(valor: boolean): string {
    return valor ? 'text-emerald-700 font-medium' : 'text-slate-400'
  }
</script>

<section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
  <div class="mb-3">
    <h2 class="text-base font-semibold text-slate-900">Matriz de permisos por rol</h2>
    <p class="text-sm text-slate-600">Vista informativa. El servidor aplica estas reglas aunque la UI oculte acciones.</p>
  </div>

  <div class="overflow-x-auto">
    <table class="min-w-full divide-y divide-slate-200 text-sm">
      <thead class="bg-slate-50 text-left text-slate-600">
        <tr>
          <th class="px-3 py-2 font-semibold">Permiso</th>
          <th class="px-3 py-2 font-semibold">ADMIN</th>
          <th class="px-3 py-2 font-semibold">FARMACEUTICO</th>
          <th class="px-3 py-2 font-semibold">CAJERO</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        {#each filas as fila (fila.permiso)}
          <tr>
            <td class="px-3 py-2 text-slate-800">
              <div class="font-medium">{fila.etiqueta}</div>
              <div class="text-xs text-slate-500">{fila.permiso}</div>
            </td>
            <td class={`px-3 py-2 ${clase(fila.roles.ADMIN)}`}>{marca(fila.roles.ADMIN)}</td>
            <td class={`px-3 py-2 ${clase(fila.roles.FARMACEUTICO)}`}>{marca(fila.roles.FARMACEUTICO)}</td>
            <td class={`px-3 py-2 ${clase(fila.roles.CAJERO)}`}>{marca(fila.roles.CAJERO)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
