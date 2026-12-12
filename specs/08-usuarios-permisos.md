# SPEC 08 — Usuarios, roles y permisos

> **Estado:** Borrador
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-11
> **Objetivo:** Gestionar usuarios de la farmacia, roles y permisos por sección, manteniendo seguridad server-side y sesiones seguras.

## Alcance

**Incluye:**

- Página `(app)/usuarios`, accesible solo `ADMIN`.
- CRUD de usuarios: `nombre`, `email`, `password`, `rol`, `activo`, `createdAt`, `updatedAt`.
- Roles `Rol`: `ADMIN`, `CAJERO`, `FARMACEUTICO`.
- Crear usuario con contraseña; contraseña mínima 8 caracteres, máximo 100; hashear con `bcryptjs`; nunca devolver `password` al cliente; `id` UUID.
- Email obligatorio, `trim`, lowercase, formato válido, duplicado rechazado; `email` no puede quedar vacío; no se puede cambiar email a uno duplicado.
- Cambiar contraseña con confirmación; hashear; invalidar sesiones del usuario salvo la actual si `ADMIN` lo pide. **Decisión concreta:** `resetPassword(usuarioId, nuevaPassword)` requiere `ADMIN`; al resetear, borrar sesiones `sesiones` del usuario.
- Cambiar rol; cambiar `activo`; activar/desactivar usuarios; no permitir desactivar ni quitar rol `ADMIN` al último `ADMIN` activo.
- No se puede desactivar ni eliminar el propio usuario `ADMIN` actual; no hay eliminación física si hay ventas referenciadas (`ventas.usuarioId onDelete: restrict`); soft-delete con `activo=false`.
- Cerrar sesiones activas de un usuario (`borrarSesionesUsuario`).
- Matriz de permisos por rol y por sección. Persistencia **no** se hace en tabla nueva en este spec; se codifica matriz por rol en servidor.
- Guardas server-side reutilizables en `src/lib/server/permisos.ts`:
  - `requerirSesion`
  - `requerirRol(...roles)`
  - `requerirPuedeModificar()` (`ADMIN` o `FARMACEUTICO`)
  - `requerirAdmin()`
  - `puede(rol, permiso)`
  - `puedeModificarDatos(rol)`
- Permisos por sección, concretos:

| Sección / permiso | ADMIN | FARMACEUTICO | CAJERO |
| --- | --- | --- | --- |
| `inicio.ver` | sí | sí | sí |
| `catalogos.ver` | sí | sí | sí |
| `catalogos.modificar` | sí | sí | no |
| `productos.ver` | sí | sí | sí |
| `productos.modificar` | sí | sí | no |
| `inventario.ver` | sí | sí | sí |
| `inventario.modificar` | sí | sí | no |
| `pos.vender` | sí | sí | sí |
| `pos.descuento` | sí | sí | no |
| `pos.editarPrecio` | sí | sí | no |
| `ventas.ver` | todas | todas | todas; decisión SPEC 06 confirma |
| `ventas.anular` | sí | sí | no |
| `ventas.reimprimir` | sí | sí | sí |
| `reportes.ver` | todo | todo | ventas propias, sin costo/margen |
| `reportes.exportar` | sí | sí | no |
| `usuarios.ver` | sí | no | no |
| `usuarios.modificar` | sí | no | no |
| `configuracion.ver` | sí | no | no |
| `configuracion.modificar` | sí | no | no |
| `fel.ver` | sí | no | no |
| `fel.modificar` | sí | no | no |

- La UI oculta acciones prohibidas, pero el servidor rechaza acciones prohibidas independientemente de lo que haga la UI.
- `locals.usuario` sigue exponiendo `id`, `nombre`, `email`, `rol`; no se expone `password`.
- Sesión se invalida al desactivar usuario; `hooks.server.ts` revalida `usuario.activo` y `rol`.
- Sesión se invalida al cambiar contraseña (salvo condición concreta arriba).
- Bloqueo de intentos de login por email (SPEC 01) se mantiene; login rechaza `activo=false` con mensaje genérico.
- Auditoría básica **incluida sin tabla nueva:** logs server `console` no son suficientes; **decisión concreta:** no crear `auditoria` en este spec. (Si se quiere historial persistente, va en spec separada.) Cambios administrativos no quedan registrados en BD en este spec.
- Reglas de contraseña: no comparar `password` en claro; no loguear contraseña; no enviar `password` al cliente; no rellenar formulario con contraseña actual.
- Validación `email`, `nombre`, `rol`; `nombre` obligatorio, trim, 2-100 caracteres.
- Animaciones y estados; `prefers-reduced-motion`.

**Fuera de alcance (para specs posteriores):**

- Permisos individuales por usuario más finos que rol.
- Permisos dinámicos editables en BD.
- Tabla `auditoria`, historial de cambios.
- Recuperación de contraseña por email.
- 2FA, SSO, OAuth, LDAP.
- Invitaciones por correo.
- Perfiles de usuario editables por no-admin.
- Permisos por sucursal o producto.

## Modelo de datos

Se reutiliza `usuarios`, `sesiones`. No se crean tablas; esta feature **no introduce cambios obligatorios de esquema**.

```ts
// usuarios
{
  id, nombre, email, password, rol, activo, createdAt, updatedAt,
}

// sesiones (SPEC 01)
{
  id, tokenHash, usuarioId, expiraEn, createdAt,
}

// Matriz en código, no en BD
type Permiso =
  | "catalogos.modificar"
  | "productos.modificar"
  | "inventario.modificar"
  | "pos.descuento"
  | "pos.editarPrecio"
  | "ventas.anular"
  | "reportes.ver"
  | "reportes.exportar"
  | "usuarios.modificar"
  | "configuracion.modificar"
  | "fel.modificar";
```

Convenciones:

- `password` guarda hash `bcryptjs`, no contraseña en claro.
- `email` es único case-insensitive; se guarda en lowercase.
- `rol` es `ADMIN`, `CAJERO`, `FARMACEUTICO`.
- `activo=false` impide login y bloquea sesiones.
- Sesión valida solo si `sesiones.expiraEn > now()`, `usuario.activo`, cookie `villamore_sesion`.
- No se puede quitar `ADMIN` al último `ADMIN` `activo`.
- No se puede borrar usuario con ventas; `activo=false`.
- `updatedAt` cambia en cada actualización incluyendo contraseña, rol, `activo`, perfil.

## Archivos afectados

- `src/routes/(app)/usuarios/+page.svelte`, `+page.server.ts`.
- `src/routes/(app)/usuarios/[id]/+page.svelte`, `+page.server.ts`. (Si se separa; si no, modal.)
- `src/lib/server/usuarios.ts`.
- `src/lib/server/permisos.ts`.
- `src/lib/server/auth.ts` (reutiliza sesiones SPEC 01; `hashPassword`, `verificarPassword`, `borrarSesionesUsuario`).
- `src/lib/validacion/usuario.ts`.
- `src/lib/components/UsuarioForm.svelte`, `ResetPasswordModal.svelte`, `RoleBadge.svelte`, `PermisosMatrix.svelte`.
- `src/hooks.server.ts` (revalidar `activo`, rol, expiración).
- `src/lib/config/navegacion.ts` (mostrar "Usuarios" solo `ADMIN`; restringir "Configuración", "FEL", etc.).

## Plan de implementación

1. Crear `src/lib/server/permisos.ts` con `puede`, `requerirRol`, `requerirPuedeModificar`, `requerirAdmin`, `puedeModificarDatos`, `SIN_PERMISO`. Aplicarlo a mutaciones existentes. Verificación: `CAJERO` no puede modificar productos; `FARMACEUTICO` sí.
2. Crear `src/lib/server/usuarios.ts` `listarUsuarios`, `obtenerUsuario`, `crearUsuario`, `actualizarUsuario`, `alternarActivo`, `cambiarRol`, `resetPassword`, `borrarSesionesUsuario`. Nunca seleccionar `password`. Verificación: listar no expone `password`.
3. Implementar `(app)/usuarios` con tabla, filtros por rol/activo, búsqueda, crear, editar, desactivar, reset. Verificación: crear `CAJERO` aparece; contraseña no se ve.
4. Hashear contraseñas con `bcryptjs`; nunca loguear. Verificación: BD `password` no es texto plano; login con contraseña creada funciona.
5. Validar email duplicado, rol válido, contraseña mínima, nombre. Verificación: duplicado rechaza; rol inválido rechaza.
6. Proteger último `ADMIN`, propio admin, usuario con ventas. Verificación: no se puede quitar último admin; no se puede desactivar a sí mismo.
7. Invalidar sesiones en `resetPassword`, `alternarActivo=false`, `cambiarRol` si se requiere, `cerrarSesiones`. Verificación: usuario con sesión abierta es redirigido a `/login`.
8. Proteger acciones y layout con `requerirAdmin`. Verificación: `FARMACEUTICO` no puede acceder `/usuarios`.
9. Conectar matriz `PermisosMatrix` (vista informativa) + guardas server. Verificación: permisos coinciden con tabla.
10. Ajustar `hooks.server.ts` y navegación por permisos. Verificación: `CAJERO` no ve `usuarios`, `fel`, `configuracion`, `reportes.exportar`.
11. `npm run check`.

## Criterios de aceptación

- [ ] `/usuarios` existe y solo `ADMIN` puede verla.
- [ ] Se puede crear, editar, activar/desactivar usuario; rol `ADMIN`, `CAJERO`, `FARMACEUTICO`.
- [ ] Contraseña nueva se hashea con `bcryptjs`; no se expone en UI; no se guarda en claro; no se devuelve al cliente.
- [ ] Cambiar contraseña con confirmación; mínimo 8 caracteres; contraseña actual no se pre-rellena.
- [ ] Reset de contraseña `ADMIN`; invalida sesiones del usuario.
- [ ] Email obligatorio, válido, lowercase, duplicado rechazado.
- [ ] `nombre`, `rol`, `activo`, `email` validados.
- [ ] No se puede desactivar ni quitar `ADMIN` al último `ADMIN` activo.
- [ ] No se puede desactivar al propio admin actual.
- [ ] No se puede borrar usuario con ventas; soft-delete.
- [ ] `CAJERO`: lee catálogos/productos/inventario, vende POS, ve/reimprime ventas, sin modificar, sin reportes amplios, sin usuarios, sin FEL, sin descuentos, sin editar precios.
- [ ] `FARMACEUTICO`: puede modificar catálogos/productos/inventario, vende, puede aplicar descuentos, editar precios, anular, reportes completos; no usuarios ni FEL/config si no aplica.
- [ ] `ADMIN`: acceso total.
- [ ] Server-side rechaza acciones prohibidas aunque la UI las oculte.
- [ ] Sesiones inválidas se rechazan; usuario inactivo no puede login ni usar sesión activa.
- [ ] `locals.usuario` no incluye `password`.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** matriz de permisos por rol en código; no hay permisos granulares en BD.
- **No:** crear tabla `permisos`, `roles`, `auditoria`.
- **Sí:** `ADMIN`, `CAJERO`, `FARMACEUTICO`; no se agregan roles.
- **Sí:** `ADMIN` y `FARMACEUTICO` pueden modificar datos; `CAJERO` solo lee, con excepción `pos.vender`, `ventas.reimprimir`. (Sigue `puedeModificarDatos` del proyecto viejo y aplica matriz concreta.)
- **Sí:** no permitir desactivar/borrar último `ADMIN`.
- **No:** recuperación por email, 2FA, SSO.
- **No:** eliminación física si hay ventas; `activo=false`.
- **Sí:** hash `bcryptjs`; cookie `httpOnly`; sesión `sesiones`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Permisos solo en UI | Siempre guardas server-side; probar acciones directas. |
| Bloqueo del último admin | Contar admins activos en transacción. |
| Usuario con ventas no se puede borrar | `activo=false`. |
| Sesiones obsoletas | Revalidar `activo`, `rol`, `expiraEn` en `hooks`. |
| Conflicto SPEC 01 `CAJERO` solo lee | `pos.vender` explícito; no bloquear venta por `puedeModificarDatos`. |
| Conflicto SPEC 05 `CAJERO` sin descuentos | Aplicar `pos.descuento` server-side. |

## Lo que **no** está en este spec

- Permisos dinámicos, roles personalizados.
- Auditoría persistente.
- 2FA, SSO, invitaciones, recuperación por correo.
- Multi-sucursal.
- Perfiles editables por usuario no admin.
