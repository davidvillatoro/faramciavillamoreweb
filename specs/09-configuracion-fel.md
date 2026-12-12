# SPEC 09 — Configuración FEL (sin PAC real)

> **Estado:** Borrador
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-11
> **Objetivo:** Agregar una pantalla de configuración FEL con datos fiscales, certificado, serie y rango, y campos FEL de venta/recibo, sin integrar facturación electrónica real ni PAC.

## Alcance

**Incluye:**

- Página `(app)/configuracion/fel`, accesible solo `ADMIN`.
- Formulario de `configuracion_fel` con campos existentes:
  - `nitEmpresa`, `nombreEmpresa`, `nombreComercial`, `direccion`, `departamento`, `municipio`.
  - `certificadoPdf`, `certificadoPin`, `pacUrl`, `pacUsuario`, `pacApiKey`, `serieFactura`, `rangoInicial`, `rangoFinal`, `ultimoNumero`, `activo`.
- Datos fiscales del emisor VillaMore; valores por defecto concretos para `nombreEmpresa='Farmacia VillaMore'`, `nombreComercial='VillaMore'`; **no inventar NIT real, certificado real, PAC real, autorización real, serie autorizada real**. Campos se guardan como los proporcione el admin.
- Secciones:
  - **Emisor:** razón social, nombre comercial, NIT, dirección, departamento, municipio.
  - **Certificado:** ruta/nombre de `certificadoPdf`, `certificadoPin` (oculto), estado informativo. No se valida firma criptográfica.
  - **PAC:** `pacUrl`, `pacUsuario`, `pacApiKey`, estado deshabilitado / "Sin conexión real". No se llama al PAC. `pacApiKey` se trata como secreto.
  - **Serie y rango:** `serieFactura`, `rangoInicial`, `rangoFinal`, `ultimoNumero`, validación numérica `rangoInicial <= rangoFinal`, `ultimoNumero` entre `rangoInicial - 1` y `rangoFinal`. No se emite DTE real.
  - **Estado:** `activo`, checklist de campos completos, mensaje "Configuración lista pero FEL real no está conectado."
- Seguridad:
  - `certificadoPin`, `pacApiKey`, `pacUsuario` nunca se devuelven completos al cliente si hay secreto; se muestra `••••` o `(sin cambios)`.
  - Campos secretos no se loguean, no se incluyen en exports, no se commitean, no se ponen en `.env` versionado.
  - En formulario, contraseñas/API key opcionales; si no se envían, conservar valor anterior. No se rellenan en el cliente. Botón "Borrar secreto" si se requiere.
- Campos FEL por venta ya existentes en `ventas`:
  - `felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado`, `felXml`, `nitReceptor`, `nombreReceptor`, `direccionReceptor`.
  - No se crean columnas nuevas.
- Datos receptor en POS/recibo:
  - `nitReceptor`, `nombreReceptor`, `direccionReceptor` opcionales.
  - Validación `nitReceptor`, si se envía, `trim`, máximo 30; `nombreReceptor`, si se envía, `trim`, máximo 150; `direccionReceptor`, si se envía, `trim`, máximo 250.
  - Consumidor final si no hay receptor; no inventar NIT `CF`.
- UI FEL en venta:
  - Campos receptor y toggle "Consumidor final".
  - Badge `felEstado` si existe; no mostrar `felUuid` si no hay certificación.
  - No ofrecer botón "Certificar" ni "Enviar PAC".
- UI FEL en recibo:
  - Si `felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado`, `nitReceptor`, `nombreReceptor`, `direccionReceptor` existen, mostrar; si no, no mostrar bloque FEL.
  - No imprimir `felXml`.
- Mensaje claro en la app: FEL preparado, **certificación electrónica real no incluida**. No afirmar cumplimiento legal.
- Permisos `ADMIN` para ver/modificar; `CAJERO` y `FARMACEUTICO` no acceden. (SPEC 08 restringe FEL a `ADMIN`.)
- Validación server-side; `updatedAt` actualizado; `id` UUID si `configuracion_fel` está vacío.
- Transiciones; `prefers-reduced-motion`.

**Fuera de alcance (for future specs / no incluido):**

- Integración real con PAC.
- Emisión real de DTE / FEL Guatemalteca.
- Firma digital con `certificadoPdf` / `certificadoPin`.
- Validación legal de NIT, serie autorizada, rangos autorizados.
- Certificar `ventas`; no se setean `felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado`, `felXml`.
- Contingencia FEL, cola de reintentos, XML generado, XSD, catálogos FEL, impuestos detallados, reportes FEL oficiales.
- Multi-emisor, multi-sucursal, multi-serie.
- Subida segura de certificado `.p12`, `.cer`, `.key`; `certificadoPdf` es ruta/referencia informativa porque el esquema solo tiene `text`. **Decisión concreta:** no se crea bucket ni almacenamiento de certificado; se guarda el nombre/ruta provisto por admin sin validar existencia del archivo ni contenido.
- `.env` con secretos FEL.

## Modelo de datos

No se crean tablas; se reutiliza `configuracion_fel`, `ventas`. Esta feature **no introduce cambios obligatorios de esquema**.

```ts
// configuracion_fel
{
  id,
  nitEmpresa, nombreEmpresa, nombreComercial?,
  direccion, departamento, municipio,
  certificadoPdf?, certificadoPin?, // secreto opcional
  pacUrl?, pacUsuario?, pacApiKey?, // secreto opcional
  serieFactura?, rangoInicial?, rangoFinal?, ultimoNumero?,
  activo, createdAt, updatedAt,
}

// ventas (campos FEL ya existentes, no se llenan por este spec salvo receptor desde POS)
{
  felUuid?, felNumeroAutorizacion?, felFechaCertificacion?,
  felEstado?, felXml?, nitReceptor?, nombreReceptor?, direccionReceptor?,
}
```

Reglas de validación:

- `nitEmpresa`, `nombreEmpresa`, `direccion`, `departamento`, `municipio` obligatorios si `activo=true`; pueden guardarse incompletos con `activo=false`.
- `nombreEmpresa` `trim`, longitud 2-150; `nombreComercial`, si se envía, máximo 150.
- `serieFactura`, si se envía, `trim`, máximo 20; `serieFactura` obligatoria si `activo=true`.
- `rangoInicial`, `rangoFinal`, `ultimoNumero`, si se envían, enteros `>= 0`; `rangoInicial <= rangoFinal`; `ultimoNumero` no se auto-incrementa.
- `pacUrl`, si se envía, debe ser URL válida `http`/`https`. No se realiza request.
- `certificadoPdf`, `pacUsuario`, `pacApiKey`, `certificadoPin` no se incluyen en respuestas públicas; `ADMIN` tampoco necesita releer secretos.
- Un solo registro activo o global en `configuracion_fel`; usar primer registro; crear si no existe.
- `activo` no significa FEL certificado; significa "configuración FEL preparada/activada en UI", no emisión real.

## Archivos afectados

- `src/routes/(app)/configuracion/+layout.svelte`.
- `src/routes/(app)/configuracion/fel/+page.svelte`, `+page.server.ts`.
- `src/lib/server/fel.ts` (`obtenerConfiguracionFel`, `guardarConfiguracionFel`, `enmascararSecretos`, `configuracionFelCompleta`, `datosEmisorRecibo`).
- `src/lib/validacion/fel.ts`.
- `src/lib/components/fel/FelForm.svelte`, `SecretoInput.svelte`, `FelEstado.svelte`, `ChecklistFel.svelte`.
- `src/routes/(app)/pos/+page.svelte`, `+page.server.ts` (campos receptor; reutiliza SPEC 05).
- `src/lib/components/Recibo.svelte`, `src/lib/server/recibos.ts` (SPEC 06 lee FEL; no certificar).
- `src/lib/config/navegacion.ts` (activar "Configuración" + FEL solo `ADMIN`).
- `docs/` **no**.

## Plan de implementación

1. Crear `src/lib/server/fel.ts` `obtenerConfiguracionFel`, `guardarConfiguracionFel`, `datosEmisorRecibo`. Nunca exponer `certificadoPin`, `pacApiKey`. Verificación: `obtenerConfiguracionFel` devuelve secretos enmascarados.
2. Implementar `(app)/configuracion/fel` con secciones, validación, estado "FEL real no conectado". Verificación: `ADMIN` puede guardar; `CAJERO`/`FARMACEUTICO` recibe acceso restringido.
3. Implementar `SecretoInput` con "sin cambios" / reemplazar / borrar; si no se envía valor, conservar. Verificación: guardar sin reenviar `pacApiKey` no lo borra.
4. Validar serie y rangos; `pacUrl`; NIT/empresa; `activo`. Verificación: `rangoInicial > rangoFinal` rechaza.
5. Conectar `nitReceptor`, `nombreReceptor`, `direccionReceptor`, consumidor final en POS. Verificación: crear venta con receptor guarda campos; sin receptor quedan `null`.
6. Conectar `Recibo` para mostrar bloque FEL solo si hay campos. Verificación: venta sin `felUuid` no muestra FEL certificado.
7. Mostrar emisor `Farmacia VillaMore` / `VillaMore`; si `configuracion_fel.activo`, usar datos guardados. Verificación: recibo usa NIT/dirección si admin los guardó.
8. Proteger server-side con `requerirAdmin`. Verificación: acciones directas de `CAJERO` son rechazadas.
9. Activar navegación. Verificación: `npm run check` pasa.

## Criterios de aceptación

- [ ] `/configuracion/fel` existe; solo `ADMIN`.
- [ ] Campos `nitEmpresa`, `nombreEmpresa`, `nombreComercial`, `direccion`, `departamento`, `municipio`, `certificadoPdf`, `certificadoPin`, `pacUrl`, `pacUsuario`, `pacApiKey`, `serieFactura`, `rangoInicial`, `rangoFinal`, `ultimoNumero`, `activo` se pueden guardar.
- [ ] `nitEmpresa`, `nombreEmpresa`, `direccion`, `departamento`, `municipio`, `serieFactura` se validan si `activo=true`.
- [ ] `pacUrl`, si se envía, es URL `http`/`https`; **no se realiza request**.
- [ ] `rangoInicial`, `rangoFinal`, `ultimoNumero` son enteros válidos; `rangoInicial <= rangoFinal`.
- [ ] `certificadoPin`, `pacApiKey`, `pacUsuario`, `certificadoPdf` no se imprimen, no se loguean, no se exponen al cliente.
- [ ] Secretos vacíos conservan valor anterior; hay acción explícita para borrar.
- [ ] No se llama a PAC, no se firma, no se certifica, no se emite FEL real.
- [ ] No se setean `felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado`, `felXml` por esta pantalla.
- [ ] POS acepta `nitReceptor`, `nombreReceptor`, `direccionReceptor`, consumidor final.
- [ ] Recibo muestra campos FEL si existen, no inventa `felUuid`, no imprime `felXml`.
- [ ] `felEstado`, si existe, se muestra como dato informativo; no se marca certificado si no hay `felUuid`.
- [ ] Mensaje claro: configuración FEL lista, certificación electrónica real no incluida.
- [ ] `CAJERO`, `FARMACEUTICO`, `ADMIN` permisos correctos; `ADMIN` puede modificar.
- [ ] No hay secretos agregados a `.env`, commits, logs, exports.
- [ ] `npm run check` pasa.

## Decisiones tomadas y descartadas

- **Sí:** FEL solo UI + datos + campos de venta/recibo; sin PAC real. (Confirmado.)
- **Sí:** reutilizar `configuracion_fel`, `ventas`; no se crean tablas ni columnas.
- **Sí:** FEL accesible solo `ADMIN`, no `FARMACEUTICO`. (SPEC 08 define `fel.modificar` solo `ADMIN`.)
- **Sí:** `certificadoPdf` guarda referencia de nombre/ruta; no se valida ni se lee el certificado.
- **No:** `.env` para `certificadoPin`, `pacApiKey`; no se versionan secretos. (El repo `.env` está versionado; no agregar más secretos.)
- **No:** integración con PAC, firma `.p12`, XML, contingencia.
- **Sí:** consumidor final opcional; no inventar NIT.
- **Sí:** no se marca `felEstado='CERTIFICADA'`; no se genera `felUuid`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `.env` versionado con secretos existentes | No agregar `certificadoPin`, `pacApiKey`, `pacUsuario` a `.env`; guardar solo si admin lo pide en BD, sin logs. |
| Cliente recibe secretos en `data` | Enmascarar `certificadoPin`, `pacApiKey`, `pacUsuario`, `certificadoPdf`; no enviar `felXml`. |
| Admin cree que FEL está legal | Mensaje explícito "FEL real no conectado"; no afirmar cumplimiento. |
| `configuracion_fel` tiene datos sensibles de PAC viejos | No exponer al cliente; permitir borrar. |
| Datos FEL de venta incompletos o de prueba | Mostrar solo lo que exista; no rellenar con datos inventados; no marcar certificado si no hay `felUuid`. |

## Lo que **no** está en este spec

- FEL real, DTE, XML, PAC, firma, certificado `.p12`, `felUuid`, `felNumeroAutorizacion`, `felFechaCertificacion`, `felEstado` generado por certificación, `felXml`.
- Reportes FEL, contingencia, impuestos, catálogos FEL.
- Almacenamiento cifrado de secretos.
- Multi-sucursal, multi-emisor, multi-serie.
