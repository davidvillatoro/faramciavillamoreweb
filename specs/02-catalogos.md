# SPEC 02 — Catálogos base

> **Estado:** Aprobado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-11
> **Objetivo:** Gestionar los catálogos auxiliares de la farmacia (categorías, laboratorios, componentes, unidades, presentaciones y clientes) con una experiencia moderna y permisos por rol.

## Alcance

**Incluye:**  

- CRUD completo de categorías.
- CRUD completo de laboratorios.
- CRUD completo de componentes activos farmacéuticos.
- CRUD completo de unidades de medida.
- CRUD completo de tipos de presentación.
- CRUD completo de clientes.
- Activar / desactivar registros (`activo`); no se eliminan físicamente si están referenciados.
- Búsqueda por texto, filtro por `activo`, orden y paginación en cada catálogo.
- Reutilización de componentes compartidos: `DataTable`, `FormularioModal`, `ConfirmarModal`, `Buscador`, `BadgeEstado`, `CampoTexto`.
- Validación de formularios en servidor y mensajes de error claros.
- Permisos: todos los roles leen; `ADMIN` y `FARMACEUTICO` pueden modificar; `CAJERO` solo consulta.
- Transiciones y feedback (toast + animación de entrada) en acciones.
- `updatedAt` se actualiza en cada cambio; `id` es UUID; `createdAt` se fija al crear.

**Fuera de alcance (para specs posteriores):**

- Productos y presentaciones de producto (SPEC 03).
- Inventario y lotes (SPEC 04).
- Punto de venta (SPEC 05).
- Importación / exportación masiva.
- Fusión de registros duplicados.
- Campos FEL adicionales para clientes más allá de los campos existentes.
- Eliminación física de registros.

## Modelo de datos

No se crean tablas. Se reutilizan tablas existentes de `src/schema.ts`. Esta feature **no introduce cambios de esquema**.

```ts
// categorias
{ id, nombre, descripcion?, activo, createdAt, updatedAt }

// laboratorios
{ id, nombre, pais?, contacto?, telefono?, email?, activo, createdAt, updatedAt }

// componentes
{ id, nombre, descripcion?, activo, createdAt, updatedAt }

// tipos_presentacion
{ id, nombre, abreviatura, descripcion?, activo, createdAt, updatedAt }

// unidades_medida
{ id, nombre, abreviatura, tipo, activo, createdAt, updatedAt }
// tipo ∈ { UNIDAD, PESO, VOLUMEN }

// clientes
{
  id, nombre, cedula?, telefono?, email?, direccion?,
  activo, createdAt, updatedAt,
}
```

Reglas de validación (servidor):

- `nombre` obligatorio, `trim`, longitud entre 2 y 100 caracteres.
- Duplicado de `nombre` (insensible a mayúsculas/minúsculas) por tabla muestra error "Ya existe un registro con ese nombre."
- `abreviatura` obligatoria en `tipos_presentacion` y `unidades_medida`, `trim`, máximo 20 caracteres; duplicado de `abreviatura` por tabla muestra error.
- `email`, si se envía, debe tener formato válido.
- `telefono`, si se envía, máximo 30 caracteres; `cedula`, si se envía, máximo 30 caracteres.
- `tipo` en unidades de medida es obligatorio y debe ser `UNIDAD`, `PESO` o `VOLUMEN`.
- Campos de texto vacíos se guardan como `null`.
- No se puede desactivar un tipo de presentación o unidad de medida si una presentación activa la usa. (Categorías y laboratorios pueden desactivarse; `onDelete` ya protege borrados.)
- No se puede desactivar un componente si un producto lo referencia en `productos_componentes`. (Se verifica en SPEC 03 si el producto restringe; la BD ya hace `onDelete: cascade`, pero la app bloquea la acción.)

## Archivos afectados

- `src/routes/(app)/catalogos/+layout.svelte`.
- `src/routes/(app)/catalogos/categorias/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/catalogos/laboratorios/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/catalogos/componentes/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/catalogos/unidades-medida/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/catalogos/tipos-presentacion/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/clientes/+page.svelte`, `+page.server.ts`.
- `src/lib/server/catalogos.ts` (queries y mutaciones compartidas).
- `src/lib/server/permisos.ts` (`requerirRol`, `requerirPuedeModificar`).
- `src/lib/validacion/*.ts`.
- `src/lib/components/DataTable.svelte`, `FormularioModal.svelte`, `ConfirmarModal.svelte`, `Buscador.svelte`, `BadgeEstado.svelte`, `CampoTexto.svelte`.
- `src/lib/config/navegacion.ts` (activar entrada "Catálogos" y "Clientes").

## Plan de implementación

1. Crear `src/lib/server/permisos.ts` con guardas de rol y `src/lib/server/catalogos.ts` con helpers `listar`, `crear`, `actualizar`, `alternarActivo`. Verificación: función de listado devuelve filas reales.
2. Crear componente `DataTable` con slots para columnas, búsqueda, paginación y estado vacío; `FormularioModal`; `ConfirmarModal`; `BadgeEstado`. Verificación: una página de prueba renderiza la tabla y abre el modal.
3. Implementar sección `catalogos/categorias`: listado + crear + editar + activar/desactivar + búsqueda, con acciones `crear`, `actualizar`, `alternarActivo`. Verificación: crear una categoría aparece en la lista con `activo=true`.
4. Replicar patrón para `laboratorios`, `componentes`, `unidades-medida`, `tipos-presentacion`, manteniendo validación de `abreviatura` y `tipo`. Verificación: `npm run check` pasa.
5. Implementar `clientes` con todos los campos, validación y filtros. Verificación: crear cliente con cedula duplicada muestra error; con datos válidos guarda.
6. Proteger mutaciones con `requerirPuedeModificar()` (`ADMIN` o `FARMACEUTICO`) y mantener lectura abierta a cualquier rol autenticado. Verificación: un `CAJERO` no ve botones de edición y la acción responde error.
7. Activar los enlaces "Catálogos" y "Clientes" en la navegación del SPEC 01. Verificación: navegar desde el dashboard entra a catálogos.
8. Agregar animaciones de entrada y toasts; respetar `prefers-reduced-motion`. Verificación: acciones muestran feedback sin layout shift.

## Criterios de aceptación

- [ ] Existen páginas `/catalogos/categorias`, `/catalogos/laboratorios`, `/catalogos/componentes`, `/catalogos/unidades-medida`, `/catalogos/tipos-presentacion`, `/clientes`.
- [ ] En cada página se puede crear, editar, activar/desactivar y buscar registros.
- [ ] No hay eliminación física de registros.
- [ ] Duplicados de `nombre` o `abreviatura` (cuando aplica) son rechazados con mensaje claro.
- [ ] `email` inválido es rechazado; `tipo` inválido en unidades es rechazado.
- [ ] `CAJERO` puede ver todas las páginas pero no puede ejecutar mutaciones.
- [ ] `ADMIN` y `FARMACEUTICO` pueden ejecutar mutaciones.
- [ ] `updatedAt` cambia en cada actualización; `createdAt` no cambia; `id` es UUID.
- [ ] Registros inactivos no aparecen en listados por defecto pero sí con filtro `mostrarInactivos`.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** soft-delete con `activo`, consistente con el esquema existente.
- **No:** eliminación física; `onDelete` de la BD queda como respaldo pero la app no la usa.
- **Sí:** reutilizar tabla `tipos_presentacion`, no confundir con `presentaciones_producto`.
- **No:** crear tabla `pagos` ni `sesiones` aquí.
- **Sí:** validación server-side obligatoria; la validación cliente es solo UX.
- **No:** librería de tablas externa; `DataTable` propia para control total.
- **Sí:** roles `ADMIN` / `FARMACEUTICO` pueden modificar, `CAJERO` solo lee (mismo criterio `puedeModificarDatos` del proyecto viejo).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Duplicados no impedidos por BD | Verificar duplicado en aplicación antes de insertar/actualizar. |
| `onDelete: cascade` en `productos_componentes` | Bloquear desactivación en app; nunca borrar físicamente. |
| Nombres parecidos ("Categoría" vs "categoría") | Comparación insensible a mayúsculas/minúsculas. |

## Lo que **no** está en este spec

- Productos, presentaciones, lotes, inventario, POS, ventas, reportes, usuarios y FEL.
- Importación/exportación de datos.
- Fusión de duplicados.
- Auditoría de cambios por registro.
