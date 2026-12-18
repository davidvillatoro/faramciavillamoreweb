<script lang="ts">
  import Check from 'lucide-svelte/icons/check';
  import Minus from 'lucide-svelte/icons/minus';

  type Rol = 'ADMIN' | 'FARMACEUTICO' | 'CAJERO';

  type FilaPermiso = {
    permiso: string;
    etiqueta: string;
    roles: Record<Rol, boolean>;
  };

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
  ];
</script>

<section class="tarjeta overflow-hidden">
  <div class="border-b border-border px-5 py-4">
    <h2 class="seccion-titulo">Matriz de permisos por rol</h2>
    <p class="mt-1 text-sm text-muted-foreground">
      Vista informativa. El servidor aplica estas reglas aunque la UI oculte acciones.
    </p>
  </div>

  <div class="overflow-x-auto">
    <table class="w-full min-w-[560px] text-sm">
      <thead class="tabla-cabecera">
        <tr>
          <th>Permiso</th>
          <th class="text-center">ADMIN</th>
          <th class="text-center">FARMACEUTICO</th>
          <th class="text-center">CAJERO</th>
        </tr>
      </thead>
      <tbody>
        {#each filas as fila (fila.permiso)}
          <tr class="fila-tabla border-b border-border last:border-b-0">
            <td class="tabla-celda">
              <div class="font-medium text-foreground">{fila.etiqueta}</div>
              <div class="mt-0.5 font-mono text-xs text-muted-foreground">{fila.permiso}</div>
            </td>
            {#each ['ADMIN', 'FARMACEUTICO', 'CAJERO'] as const as rol (rol)}
              <td class="tabla-celda text-center">
                {#if fila.roles[rol]}
                  <span
                    class="badge-exito inline-flex size-6 items-center justify-center rounded-full p-0"
                    aria-label="Permitido"
                  >
                    <Check size={14} strokeWidth={2.2} />
                  </span>
                {:else}
                  <span
                    class="inline-flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
                    aria-label="No permitido"
                  >
                    <Minus size={14} strokeWidth={2} />
                  </span>
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
