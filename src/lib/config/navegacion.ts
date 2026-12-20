import type { ComponentType } from 'svelte';
import BarChart3 from 'lucide-svelte/icons/bar-chart-3';
import Boxes from 'lucide-svelte/icons/boxes';
import ClipboardList from 'lucide-svelte/icons/clipboard-list';
import FileText from 'lucide-svelte/icons/file-text';
import LayoutDashboard from 'lucide-svelte/icons/layout-dashboard';
import Package from 'lucide-svelte/icons/package';
import Receipt from 'lucide-svelte/icons/receipt';
import Settings from 'lucide-svelte/icons/settings';
import ShoppingCart from 'lucide-svelte/icons/shopping-cart';
import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
import TrendingUp from 'lucide-svelte/icons/trending-up';
import Users from 'lucide-svelte/icons/users';

export type RolUsuario = NonNullable<App.Locals['usuario']>['rol'];

export type GrupoNavegacion = 'Operación' | 'Inventario' | 'Administración';

export type SeccionNavegacion = {
  id: string;
  titulo: string;
  href: string;
  icono: ComponentType;
  roles: RolUsuario[];
  proximamente: boolean;
  grupo: GrupoNavegacion;
};

const todosLosRoles: RolUsuario[] = ['ADMIN', 'CAJERO', 'FARMACEUTICO'];

export const gruposNavegacion: GrupoNavegacion[] = ['Operación', 'Inventario', 'Administración'];

export const navegacion: SeccionNavegacion[] = [
  {
    id: 'inicio',
    titulo: 'Inicio',
    href: '/',
    icono: LayoutDashboard,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Operación',
  },
  {
    id: 'punto-venta',
    titulo: 'Punto de venta',
    href: '/pos',
    icono: ShoppingCart,
    roles: ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
    proximamente: false,
    grupo: 'Operación',
  },
  {
    id: 'ventas',
    titulo: 'Ventas',
    href: '/ventas',
    icono: Receipt,
    roles: ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
    proximamente: false,
    grupo: 'Operación',
  },
  {
    id: 'clientes',
    titulo: 'Clientes',
    href: '/clientes',
    icono: Users,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Operación',
  },
  {
    id: 'solicitudes',
    titulo: 'Solicitudes',
    href: '/solicitudes',
    icono: ClipboardList,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Operación',
  },
  {
    id: 'productos',
    titulo: 'Productos',
    href: '/productos',
    icono: Package,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Inventario',
  },
  {
    id: 'inventario',
    titulo: 'Inventario',
    href: '/inventario',
    icono: Boxes,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Inventario',
  },
  {
    id: 'alertas',
    titulo: 'Vencimientos y stock',
    href: '/inventario/alertas',
    icono: TriangleAlert,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Inventario',
  },
  {
    id: 'catalogos',
    titulo: 'Catálogos',
    href: '/catalogos/categorias',
    icono: FileText,
    roles: [...todosLosRoles],
    proximamente: false,
    grupo: 'Inventario',
  },
  {
    id: 'reportes',
    titulo: 'Reportes',
    href: '/reportes',
    icono: BarChart3,
    roles: ['ADMIN'],
    proximamente: false,
    grupo: 'Administración',
  },
  {
    id: 'predicciones',
    titulo: 'Predicciones',
    href: '/predicciones',
    icono: TrendingUp,
    roles: ['ADMIN'],
    proximamente: false,
    grupo: 'Administración',
  },
  {
    id: 'usuarios',
    titulo: 'Usuarios',
    href: '/usuarios',
    icono: Users,
    roles: ['ADMIN'],
    proximamente: false,
    grupo: 'Administración',
  },
  {
    id: 'configuracion',
    titulo: 'Configuración',
    href: '/configuracion',
    icono: Settings,
    roles: ['ADMIN'],
    proximamente: true,
    grupo: 'Administración',
  },
  {
    id: 'fel',
    titulo: 'FEL',
    href: '/fel',
    icono: FileText,
    roles: ['ADMIN'],
    proximamente: true,
    grupo: 'Administración',
  },
];

export function navegacionPorRol(rol: RolUsuario): SeccionNavegacion[] {
  return navegacion.filter((seccion) => seccion.roles.includes(rol));
}

export function rolTieneAcceso(rol: RolUsuario, idSeccion: string): boolean {
  return navegacionPorRol(rol).some((seccion) => seccion.id === idSeccion);
}

export function seccionPorId(rol: RolUsuario, idSeccion: string): SeccionNavegacion | null {
  return (
    navegacionPorRol(rol).find(
      (seccion) => seccion.id === idSeccion && !seccion.proximamente,
    ) ?? null
  );
}
