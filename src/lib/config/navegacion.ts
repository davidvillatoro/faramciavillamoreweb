import type { ComponentType } from 'svelte'
import BarChart3 from 'lucide-svelte/icons/bar-chart-3'
import Boxes from 'lucide-svelte/icons/boxes'
import ClipboardList from 'lucide-svelte/icons/clipboard-list'
import FileText from 'lucide-svelte/icons/file-text'
import LayoutDashboard from 'lucide-svelte/icons/layout-dashboard'
import Package from 'lucide-svelte/icons/package'
import Receipt from 'lucide-svelte/icons/receipt'
import Settings from 'lucide-svelte/icons/settings'
import ShoppingCart from 'lucide-svelte/icons/shopping-cart'
import TriangleAlert from 'lucide-svelte/icons/triangle-alert'
import Users from 'lucide-svelte/icons/users'

export type RolUsuario = NonNullable<App.Locals['usuario']>['rol']

export type SeccionNavegacion = {
  id: string
  titulo: string
  href: string
  icono: ComponentType
  roles: RolUsuario[]
  proximamente: boolean
}

const todosLosRoles: RolUsuario[] = ['ADMIN', 'CAJERO', 'FARMACEUTICO']

export const navegacion: SeccionNavegacion[] = [
  {
    id: 'inicio',
    titulo: 'Inicio',
    href: '/',
    icono: LayoutDashboard,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'punto-venta',
    titulo: 'Punto de venta',
    href: '/pos',
    icono: ShoppingCart,
    roles: ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
    proximamente: false,
  },
  {
    id: 'productos',
    titulo: 'Productos',
    href: '/productos',
    icono: Package,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'solicitudes',
    titulo: 'Solicitudes',
    href: '/solicitudes',
    icono: ClipboardList,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'inventario',
    titulo: 'Inventario',
    href: '/inventario',
    icono: Boxes,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'alertas',
    titulo: 'Alertas',
    href: '/inventario/alertas',
    icono: TriangleAlert,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'catalogos',
    titulo: 'Catálogos',
    href: '/catalogos/categorias',
    icono: FileText,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'clientes',
    titulo: 'Clientes',
    href: '/clientes',
    icono: Users,
    roles: [...todosLosRoles],
    proximamente: false,
  },
  {
    id: 'ventas',
    titulo: 'Ventas',
    href: '/ventas',
    icono: Receipt,
    roles: ['ADMIN', 'CAJERO', 'FARMACEUTICO'],
    proximamente: false,
  },
  {
    id: 'reportes',
    titulo: 'Reportes',
    href: '/reportes',
    icono: BarChart3,
    roles: ['ADMIN'],
    proximamente: false,
  },
  {
    id: 'usuarios',
    titulo: 'Usuarios',
    href: '/usuarios',
    icono: Users,
    roles: ['ADMIN'],
    proximamente: false,
  },
  {
    id: 'configuracion',
    titulo: 'Configuración',
    href: '/configuracion',
    icono: Settings,
    roles: ['ADMIN'],
    proximamente: true,
  },
  {
    id: 'fel',
    titulo: 'FEL',
    href: '/fel',
    icono: FileText,
    roles: ['ADMIN'],
    proximamente: true,
  },
]

export function navegacionPorRol(rol: RolUsuario): SeccionNavegacion[] {
  return navegacion.filter((seccion) => seccion.roles.includes(rol))
}

export function rolTieneAcceso(rol: RolUsuario, idSeccion: string): boolean {
  return navegacionPorRol(rol).some((seccion) => seccion.id === idSeccion)
}
