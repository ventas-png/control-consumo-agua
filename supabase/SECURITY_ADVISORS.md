# Advisors de seguridad de Supabase — estado y excepciones aceptadas

Registro de decisiones sobre los advisors de seguridad del proyecto `control-agua`
(`get_advisors type=security`). Pertenece al **Track T5 · Infra/Ops/Seguridad**.

## Resueltos

| Advisor | Qué se hizo | Dónde |
|---|---|---|
| `0011` `function_search_path_mutable` | `search_path` fijo en las funciones de `public` | `20260521000001_security_harden_trigger_functions.sql`, `20260603120000_security_harden_function_grants.sql` |
| `0028/0029` `anon … SECURITY DEFINER executable` | revocado `EXECUTE` de `anon` en 15 funciones (3 triggers + 4 de frontend + 8 de infra/worker) | `20260603120000_security_harden_function_grants.sql` (PR #324) |
| `0028/0029` `anon … SECURITY DEFINER executable` — **sólo en reconstrucciones** | producción ya las tenía cerradas a mano, pero las migraciones no lo registraban: una Preview limpia (#856) nacía con SIETE funciones ejecutables por `anon`. Se declara la matriz de producción: `sso_lookup_domain` conserva `anon` (excepción de `security-guard.allowlist.json`), `buscar_cliente_para_onboarding` conserva `authenticated`, y las otras cinco quedan sólo para `service_role` | `20260911223000_declarar_acl_definer_expuestas_anon.sql`, verificada en `supabase/tests/acl_definer_expuestas_anon/` y en el replay de `supabase/tests/replay_acl_helpers/` |

## Revisión del 2026-12-01 — 279 avisos, 11 cerrados

Estado del Security Advisor de producción ese día: 4 `0011`, 1 `0028` y 274
`0029`. Se cruzó cada función marcada con el catálogo vivo (policies, vistas,
CHECK, DEFAULT, índices, cron y cuerpos de función) y con `src/` y
`supabase/functions/`.

**Cerrados por `20261231001300_security_advisors_search_path_y_acl_internas.sql` (11):**

- `0011` × 4 — `search_path` fijo en `conta_normalizar_moneda`,
  `limpieza_tarea_trabajada`, `recepcion_llamada_de_cliente` y
  `rbac_install_company_policies`. Esta última además deja de ser ejecutable
  por `PUBLIC`/`anon`/`authenticated`: es una utilidad de migraciones.
- `0029` × 7 — sin `EXECUTE` para `authenticated`: `conta_anio_cerrado`,
  `conta_periodo_cerrado`, `conta_cuenta_para`, `conta_tasa_vigente`,
  `gasto_tiene_asiento`, `sincronizar_estado_personal` y
  `fn_notificar_anuncio_comunidad`. Sólo las llaman otras SECURITY DEFINER o un
  trigger.

**Quedan 268, por diseño:**

| Grupo | Cuántas | Por qué necesitan el grant |
|---|---|---|
| RPC que llama la aplicación | 195 | Son la puerta de entrada; la autorización vive dentro (ver abajo). |
| Helpers usados en policies o vistas | 52 | Se evalúan como parte de la consulta del propio rol. |
| Llamadas desde funciones o triggers SECURITY INVOKER | 9 | Corren con los permisos del usuario: `agua_fuente_de_mi_empresa`, `agua_lectura_por_idempotencia`, `agua_lecturas_inconsistencias`, `company_is_active`, `compras_import_cuenta`, `plantillas_puede_editar`, `rrhh_cargo_valido`, `rrhh_turno_valido`, `rutina_bloquear_si_nueva`. |
| ACL fijada por otra migración y su prueba | 11 | `assert_company_scope` (la ejercita `fail_open_sin_perfil`), `get_my_user_id` y `has_admin_company_access` (matriz de `20260910000150`), `conta_anular_anticipo`, `conta_anular_cobro_cargo` y `conta_revertir_aplicacion_saldo_favor` («authenticated sí» en `conta_saldos_favor` y `conta_cobros_cargos`), `conta_borrador_tc_asignar_periodo`, `conta_borradores_sin_conversion` y `conta_reprocesar_diferenciales_cambiarios` (RPC de operación con su suite), `compras_resolver_cuenta_linea` y `recepcion_pieza_existe`. |
| `0028` `sso_lookup_domain` | 1 | La pantalla de login la llama antes de iniciar sesión; sólo anuncia dominios verificados. |

**Pendiente, fuera del alcance del lint.** `company_write_enabled`,
`conta_moneda_base` y `conta_tasa_entre` responden sobre la empresa que se les
pase sin comprobar pertenencia (dato de bajo riesgo). No se les puede quitar el
grant —las usan triggers SECURITY INVOKER—; cerrarlo exige un guard en el
cuerpo. `buscar_cliente_para_onboarding` no limita intentos.

## Excepciones aceptadas (no se accionan, con justificación)

### `0014` `extension_in_public` — `pg_net`
`pg_net` es **no-relocatable** (`pg_extension.extrelocatable = false`), por lo que
`ALTER EXTENSION pg_net SET SCHEMA …` **falla**. Además, todos sus objetos llamables
(`net.http_post`, `net.http_request_queue`, …) **ya viven en el schema `net`**, no en
`public`; el advisor se dispara solo porque el *namespace registrado* de la extensión es
`public`. Limpiarlo exige `DROP EXTENSION pg_net; CREATE EXTENSION pg_net WITH SCHEMA
extensions;`, lo que **borra la cola `net.http_request_queue` y los requests en vuelo** y
reinicia el worker — una ventana en la que todo el HTTP de cron (email worker c/5min,
billing sync, reportes, route reminders) falla. El beneficio de seguridad es marginal
(nada de pg_net queda expuesto en `public`). **Se acepta el WARN.** Revisar si Supabase
hace `pg_net` relocatable o publica un path soportado de migración de schema.

### `authenticated … SECURITY DEFINER executable` — RPCs de entrada con scope interno
El advisor marca TODA función SECURITY DEFINER ejecutable por `authenticated`
(~119 WARN). Para las RPC de entrada del cliente ese GRANT es **el diseño**, no
un descuido: existen precisamente para que el cliente NO necesite privilegios
de tabla, y la autorización vive DENTRO (`assert_company_scope` + familias de
permisos, fail-closed) — p. ej. `cerrar_tarea_y_consumir_insumos` y
`consumir_insumos_tarea` (20260907001000/001100), cuyos guards se verifican
ejecutándolos en `supabase/tests/cierre_consumo_atomico/`. Los motores internos
que escriben (`tarea_bloque_consumir_reclamado`, las funciones de trigger de
20260907000800) tienen el `EXECUTE` REVOCADO a `authenticated` y sus postdeploy
lo comprueban contra el catálogo vivo. **Se acepta el WARN por función de
entrada**; una función de esta lista SIN guard de scope interno sí sería un
hallazgo (regla (b) de `migrations-guard` lo caza en CI).

### `0028/0029` `anon … SECURITY DEFINER executable` — `user_has_permission`, `company_has_feature`
Son helpers usados **dentro de policies RLS** de ~150 tablas y se evalúan como parte del
query del propio rol. Revocar su `EXECUTE` a `anon` rompería la evaluación de las policies
en cualquier tabla accesible por `anon` (error de permisos en la función en vez de devolver
0 filas). Pendiente: **análisis de accesibilidad-`anon` por tabla** antes de cualquier
cambio (PR futuro de T5).

## Storage — aislamiento cross-tenant (`infra:I14`)

**Hallazgo:** varias policies de `storage.objects` chequean solo `bucket_id` para el rol
`authenticated`, sin scoping por company/path → un usuario logueado puede listar/leer/
escribir/borrar archivos de **otros tenants**. Causa raíz: el primer segmento del path no es
el `company_id` (salvo donde se indica).

| Bucket | Path de subida | Estado |
|---|---|---|
| `report-attachments` | `${company_id}/…` | ✅ ya scopeado (modelo a seguir) |
| `company-logos` | `${company_id}/…` | ✅ WRITE scopeado en fase 1 (`20260603150000`); READ amplio (logo no sensible) |
| `pagos-comprobantes` | `comprobantes/${auth.uid()}/…` | ✅ scopeado en fase 2 (`20260603160000`): WRITE carpeta-propia, READ dueño/staff-de-company |
| `registro-fotos` | `${cliente_id}/${ts}` | ✅ scopeado (`20260603210000`): path normalizado (era `registros/${id}_${ts}`); READ residente/staff-de-company, WRITE staff |
| `condominios-media` | `${project_id}/<categoría>/<ts>-<rand>` | ✅ scopeado (`20260603220000`, aplicado a prod 2026-06-03): path normalizado (era `<categoría>/…` sin tenant); READ/WRITE staff por `projects` RLS, residente ESTRICTO a projects de sus unidades. 42 objetos migrados (Storage API copy+delete) + 7 huérfanos en cuarentena `_orphans/` |
| `mudanza-docs` | `${unidad_id}/…` | ✅ scopeado (`20260603180000`) vía RLS de `unidades` (cubre residente y staff) |
| `project-logos` | `${project_id}/…` | ✅ WRITE scopeado (`20260603170000`) vía `projects.company_id`; READ amplio |
| `conv-attachments` | `${conversation_id}/…` | ✅ scopeado (`20260603200000`) vía RLS de `conversations` (READ/WRITE; cubre staff y residente) |

**Fase 1 (hecha):** `company-logos` WRITE scopeado por `get_my_company_id()` (o
`is_super_admin()`); `file_size_limit` en `conv-attachments` (10 MiB) y `report-attachments`
(25 MiB).

**Fase 2 (hecha):** `pagos-comprobantes` scopeado (`20260603160000`). El path es
`comprobantes/${auth.uid()}/…` (único uploader = portal residente; lector = gestor de cobros).
WRITE (insert/update/delete) → solo carpeta propia o `super_admin`; READ → dueño OR
`super_admin` OR staff de la company dueña del registro, vía `pagos.registro_id →
registros.project_id → projects.company_id` (misma lógica de roles que `pagos_select`).
> ⚠️ Hallazgo lateral: `PagoManualModal` (portal) inserta `pagos.project_id = null` y no hay
> trigger de backfill → los pagos creados desde el portal **no son visibles** para el gestor
> vía `pagos_select` (que filtra por `project_id`). El READ del comprobante se mapea por
> `registros.project_id` para ser robusto a esto, pero el fix de visibilidad de `pagos`
> (backfill de `project_id` desde el registro) queda pendiente en #335.

**Fase 3 (hecha):** `condominios-media` scopeado (`20260603220000`, aplicado a prod 2026-06-03).
Convención nueva `${project_id}/<categoría>/<archivo>`: los uploaders genéricos reciben el
project_id activo vía `MediaScopeContext` (provider en `CondominiosSection` para staff y en
`CondominiosClientPortal` para residentes). Policy con misma expresión en los 4 comandos: staff
(`get_my_company_id()` not null) por `projects` RLS; residente ESTRICTO a los projects de sus
unidades activas. Runbook ejecutado en orden (deploy código → migrar objetos → aplicar policy;
la policy va al final o los objetos en path viejo quedan invisibles):
- **42 objetos** referenciados migrados (copy+delete vía Storage API + update de columnas).
- **7 huérfanos** (sin fila que los referencie) movidos a cuarentena `_orphans/` (reversibles;
  purgables luego). Cobertura verificada en prod: 49 = 42 (→ 1 project único, 0 ambiguos) + 7.
- Verificado post-aplicación: 0 objetos en path viejo, 4 policies scopeadas, `get_advisors` sin
  hallazgos nuevos.
- Limpieza posterior (2026-06-03): purgados los 7 huérfanos de `_orphans/`; y de las refs de BD
  que quedaron en path viejo, **44 eran duplicados** (varias filas → mismo objeto) que la
  migración por-path no actualizó → **re-apuntadas** a la ruta scopeada (imágenes recuperadas);
  **9 genuinamente colgadas** (sin objeto) → `NULL`. Estado final: todas las refs `scoped`.

**Fase 4 (hecha):** `allowed_mime_types` en los 2 buckets que faltaban
(`20260603230000`): `report-attachments` → `[text/csv, application/pdf, xlsx]` (y se normalizó
`mimeFor()` a `text/csv` bare); `conv-attachments` → `[image/*, application/pdf, xlsx, xls, docx,
doc, text/csv]` (matchea el `accept` del chat; usa `file.type` del browser, sin el problema de
magic-bytes). El resto de buckets ya tenía la lista seteada.

**Fase 5 (hecha):** fix del mime de office en `FileUploader` (bucket `condominios-media`). Subía
con el mime **magic-detectado** del contenedor (`application/zip` para docx/xlsx, `application/x-cfb`
para doc/xls), que **no** está en el `allowed_mime_types` → las subidas de documentos Office se
rechazaban (verificado: el bucket tenía 0 objetos Office). Se agregó `resolveUploadContentType()`
en `fileValidation.ts` que refina el contenedor genérico al mime de office preciso por extensión
(manteniendo la validación magic-byte); un `.zip` real sigue como `application/zip` (rechazado donde
no esté permitido). No afectaba a `conv-attachments` (usa `file.type`) ni a `mudanza-docs`
(`PortalMudanzaTab` valida categoría `image`).

**Fases siguientes (tracked en #335):**
- (ninguna pendiente de I14 storage.)

> Validar cada fase en Supabase Preview antes de prod: los paths existentes deben matchear la
> policy nueva, o los archivos quedan inaccesibles.
