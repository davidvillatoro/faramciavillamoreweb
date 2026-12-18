# SPEC 14 — Productos solicitados

> **Estado:** Aprobado
> **Depende de:** SPEC 03, SPEC 08
> **Fecha:** 2026-12-16
> **Objetivo:** Registrar los productos que los clientes piden y no existen en el catálogo, con un contador de clientes por nombre, para decidir qué comprar.

## Por qué existe este spec

Hoy no queda registro de lo que los clientes piden y la farmacia no tiene. Sin ese dato, las decisiones de compra se basan en intuición. Este spec agrega un registro simple: nombre del producto y cuántos clientes lo pidieron.

## Alcance

**Incluye:**

- Tabla nueva `productos_solicitados` con contador por nombre, independiente de `productos` y del resto de las tablas.
- Página `/solicitudes`: listado con búsqueda en vivo, filtro por estado, orden por cantidad de clientes.
- Alta de solicitud: si el nombre normalizado ya existe, suma 1 a `cantidadClientes`; si no, crea la fila con 1.
- Solo ADMIN cambia estado, edita el nombre y elimina. Todos los roles registran y consultan.
- Entrada "Solicitudes" en la navegación.
- Permisos `solicitudes.ver` (todos) y `solicitudes.modificar` (ADMIN).
- SQL manual para la tabla, el enum y el índice único.

**Fuera de alcance (for future specs / no incluido):**

- Datos personales del cliente (nombre, teléfono, notas).
- Botón "registrar búsqueda sin resultados" desde el POS.
- Conversión automática de una solicitud en producto.
- Avisos o notificaciones cuando llega el producto.
- Fusión automática de nombres parecidos.

## Modelo de datos

```ts
export const estadoSolicitudEnum = pgEnum('estado_solicitud', [
  'PENDIENTE',
  'ATENDIDO',
  'DESCARTADO',
])

export const productosSolicitados = pgTable('productos_solicitados', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  cantidadClientes: integer('cantidadClientes').notNull().default(1),
  estado: estadoSolicitudEnum('estado').notNull().default('PENDIENTE'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull(),
})
```

Con índice único en `nombre` (ya normalizado en minúscula).

Reglas:

- `nombre`: obligatorio, `trim`, 2–150 caracteres, guardado con `normalizarTexto`.
- Registrar un nombre existente: `cantidadClientes = cantidadClientes + 1`, `updatedAt = now()`. El estado no cambia automáticamente.
- Editar nombre: solo ADMIN; si el nuevo nombre ya existe, se rechaza con error.
- Eliminar: solo ADMIN.
- Orden por defecto: `cantidadClientes` descendente.

## Archivos afectados

- `src/schema.ts`: enum y tabla.
- `src/lib/server/solicitudes.ts` (nuevo): `listarSolicitudes`, `registrarSolicitud`, `cambiarEstado`, `editarNombre`, `eliminarSolicitud`.
- `src/lib/validacion/solicitud.ts` (nuevo).
- `src/routes/(app)/solicitudes/+page.svelte` y `+page.server.ts`.
- `src/lib/components/solicitudes/TablaSolicitudes.svelte` (nuevo).
- `src/lib/config/navegacion.ts`: entrada "Solicitudes".
- `src/lib/server/permisos.ts` y `src/lib/components/PermisosMatrix.svelte`.
- `sql/14-productos-solicitados.sql` (nuevo).

## Plan de implementación

1. Agregar el enum y la tabla en `src/schema.ts` y el SQL manual.
2. Crear `solicitudes.ts` con registrar (upsert + 1) y listar.
3. Crear `/solicitudes` con la tabla, búsqueda en vivo y filtro por estado.
4. Agregar permisos y entrada de navegación.
5. Agregar acciones de ADMIN: cambiar estado, editar nombre y eliminar.
6. `npm run check`, `npm run build` y pruebas manuales por rol.

## Criterios de aceptación

- [ ] Registrar "ibuprofeno" crea una fila con `cantidadClientes = 1`.
- [ ] Registrar "IBUPROFENO" después deja una sola fila con `cantidadClientes = 2`.
- [ ] Registrar "Ibuprofeno 400 mg" y "ibuprofeno 400 mg" deja una sola fila.
- [ ] CAJERO puede registrar y ver, pero recibe 403 al cambiar estado.
- [ ] ADMIN puede cambiar estado, editar nombre y eliminar.
- [ ] La tabla `productos_solicitados` es independiente y no altera `productos` ni otras tablas.
- [ ] `/productos` no consulta `productos_solicitados` ni muestra la pestaña "Solicitados".
- [ ] El listado ordena por `cantidadClientes` descendente.
- [ ] `npm run check` pasa.
- [ ] `npm run build` pasa.

## Decisiones tomadas y descartadas

- **Sí:** contador por nombre normalizado. Es lo que se necesita para decidir qué comprar.
- **Sí:** sin datos personales del cliente. Menos datos sensibles.
- **Sí:** un solo acceso en `/solicitudes`. `/productos` queda solo para el catálogo y no depende de `productos_solicitados`.
- **No:** pestaña "Solicitados" dentro de `/productos` (retirada tras revisión del 2026-12-18).
- **No:** una fila por pedido; se descartó porque infla la tabla y obliga a agrupar después.
- **No:** botón desde el POS.
- **No:** conversión automática a producto.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Nombres muy distintos para el mismo producto no se agrupan | ADMIN puede editar el nombre; si colisiona, se rechaza y se indica. |
| Duplicados por diferencias de tipeo | Búsqueda fuzzy en el listado para detectarlos a simple vista. |
| Registros con el mismo nombre pero distinto acento | `normalizarTexto` no quita acentos; se documenta y se corrige con edición. |

## Lo que **no** está en este spec

- Datos del cliente.
- Notificaciones.
- Integración con el POS.
- Compras o proveedores.
