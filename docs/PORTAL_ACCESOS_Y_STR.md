# Portal del residente: qué ve cada persona y el estado mensual STR

Migraciones:
- `20261231001900_portal_accesos_por_miembro_y_str`: la selección, las altas y el estado STR. Reversa: `scripts/reversion-portal-accesos-str.sql`.
- `20261231002000_portal_accesos_en_rls`: la base niega lo que la selección quita. Reversa: `scripts/reversion-portal-accesos-rls.sql`.
- `20261231002300_portal_familia_en_pausa_por_renta`: mientras la unidad está rentada, la familia del propietario queda en pausa. Reversa: `scripts/reversion-portal-familia-en-pausa.sql`.

## Qué resuelve

1. **Familia.** El propietario daba acceso a su familia (hasta 3) y todos veían lo mismo. Ahora, al darlo, marca qué secciones de la unidad verá esa persona. Después lo cambia con **🔑 Accesos** en *Mi Unidad › Accesos de mi unidad*.
2. **Inquilino.** Con la renta aprobada como arrendamiento, el alta del inquilino en *Rentas* sale **precargada** con lo que el propietario escribió en la solicitud: nombre, documento, email y teléfono. La fecha de nacimiento se pide aparte. Las secciones también vienen **propuestas** según quién paga cada servicio. El propietario confirma o ajusta.
3. **STR.** Con la unidad en renta de corto plazo, el propietario conserva todo su acceso. Además, el selector superior del portal suma **🏨 STR**, junto a *Condominios* y *Agua*. Ahí ve el **estado mensual** de su unidad: ocupación, estadías, ingresos por concepto, comisión, gastos a su cargo, lo que se le acredita y la tabla de reservas. Puede bajarlo en PDF. Es el mismo estado que la administradora genera en *Manejo de Rentas › Finanzas*.

## Modelo

`unidad_residentes.accesos text[]` — lo que ve **esa** persona en **esa** unidad.

- `NULL` = lo de siempre para su rol: todas las secciones operativas, sin el estado STR. Las personas registradas antes de la migración quedan así.
- Sólo cuenta para `familiar` y `arrendatario`. El propietario lo ve todo.
- Catálogo (`portal_accesos_operativos()` + `'str'`, con `CHECK`): `reservas, cuenta, tickets, visitantes, paquetes, correspondencia, anuncios, mudanza, mascotas, vehiculos, str`. Su espejo en el front es `src/lib/portalAccesos.ts`, y una prueba compara los dos.
- *Mi Unidad* se ve siempre. *Rentas*, *Asambleas* y *Transparencia* son del propietario y no se delegan.
- Si cambia el `tipo` de la fila (la familia que pasa a inquilina), la selección vuelve a `NULL`.

## Reglas (las exige el servidor)

- Sólo el propietario de la unidad da, cambia o lee estos accesos (`mis_unidades_propietario_ids()`).
- Al **inquilino** nunca se le da `str`: es dinero del propietario (`PORTAL_ACCESO_STR_SOLO_FAMILIA`).
- La **familia del inquilino** no ve más que el inquilino (`PORTAL_ACCESO_FUERA_DEL_INQUILINO`). Si al inquilino se le quita algo, también se le quita a su núcleo, y la RPC devuelve a cuántos ajustó.
- La pantalla sólo ofrece lo que el propietario ve en la unidad: lo que la empresa apagó en el condominio o el plan no incluye no aparece. Al editar se conserva lo que la persona ya tenía y la pantalla no ofrece hoy.

## La base niega lo que la selección quita (`20261231002000`)

La selección no sólo oculta pestañas: lo que el propietario le quitó a una persona tampoco se lee ni se escribe por la API.

- `mis_unidades_sin_acceso(acceso)` → las unidades donde quien entra es familiar o inquilino y su selección no incluye ese acceso. Está vacía para el propietario (por `unidades.cliente_id` o con fila `propietario`), para quien tiene `accesos` en `NULL`, para el personal y para anon. `mis_unidades_ids_con(acceso)` = `mis_unidades_ids()` menos esas.
- **Una política `RESTRICTIVE` por tabla de pestaña**, `<tabla>_accesos_portal` (`FOR ALL TO authenticated`). Es una resta: no toca ninguna política existente. A quien no tiene una unidad vedada no le cambia nada.

| Acceso | Tablas |
| --- | --- |
| `reservas` | `reservas_amenidades`, `prestamos_equipo` |
| `cuenta` | `cuotas_condominio`, `avisos_cobro`, `recibos_digitales`, `historial_saldos_unidad`, `cargos_adicionales_unidad`, `recargos_mora`, `convenios_cuota_cond`, `planes_pago_condominio`, `cobranza_judicial`, `gestion_cobranza` |
| `tickets` | `tickets_mantenimiento` (y `comentarios_ticket`, cuya política lee el ticket con la RLS de quien entra) |
| `visitantes` | `visitantes`, `visitas_frecuentes` |
| `paquetes` / `correspondencia` | `paquetes_recibidos`, según `clase` (y la vista `correspondencia_condominio` y las fotos de `recepcion-evidencias`, que leen la pieza con la RLS de quien entra) |
| `anuncios` | `comunicados_condominio` (los dirigidos a la unidad) |
| `mudanza` | `solicitud_mudanza_unidad` |
| `mascotas` | `mascotas` |
| `vehiculos` | `vehiculos_residentes` |

- **Las RPC de cada sección** (`SECURITY DEFINER`, la RLS no las alcanza) piden la membresía con el acceso. Son:
  - `portal_reservar_amenidad` y `portal_cancelar_reserva`
  - `paquete_autorizar_salida` y `paquete_firmar_recepcion`
  - `portal_reservar_mascota` y `portal_enviar_mascota`
  - `portal_reservar_vehiculo` y `portal_enviar_vehiculo`

  Se parchean en sitio, como `20261029000000`: el reemplazo se hace sólo si la llamada vieja aparece exactamente una vez. El post-vuelo exige que dueño, ACL, `SECURITY DEFINER` y `search_path` queden como estaban.
- **El cobro con tarjeta** (`create-charge`, con `service_role`) aplica la misma regla en `residentePuedePagarCuota`: sin `cuenta` no se paga la cuota.

## La familia del propietario, en pausa mientras la unidad está rentada (`20261231002300`)

Regla de producto (escrita desde `20260825000000`, aplicada desde esta migración): **mientras la unidad tiene un arrendatario activo, la familia del propietario no entra al portal de esa unidad.** Vuelve sola, con lo que veía, cuando termina la renta.

- **Cuándo empieza.** Al dar acceso al inquilino (en *Rentas*, o el personal en su pantalla de residentes). La solicitud aprobada sola no la pausa: hasta que el inquilino tiene acceso, la familia sigue entrando.
- **Cuándo termina.** Cuando ya no queda ningún arrendatario activo en la unidad: el propietario le quita el acceso al inquilino, da de baja la renta, o el personal borra o desactiva la fila.
- **A quién toca.** A los familiares cuyo núcleo es un dueño de la unidad (`unidades.cliente_id` o una fila `propietario` activa), o sea, la familia del propietario y la de cada copropietario. **No** toca a la familia del inquilino ni a los familiares sin núcleo (los asigna el personal).
- **Cómo.** `unidad_residentes.suspendido_por_renta` + `activo = false`. Un trigger (`trg_unidad_residentes_familia_en_pausa`) lo mantiene, venga el cambio de donde venga. Como toda membresía del portal exige `activo = true` (`mis_unidades_ids`, `mis_unidad_roles`, `mis_proyectos_ids`, las RPC del portal, los avisos, `create-charge`), la pausa lo cierra todo sin tocar ninguna política.
- **Con alguien en pausa:**
  - reactivarlo a mano no sirve: el trigger lo vuelve a pausar;
  - darlo de alta otra vez se rechaza (`PORTAL_FAMILIAR_EN_PAUSA`): pasaría al núcleo del inquilino y perdería la vuelta automática;
  - el propietario sí puede quitarle el acceso o cambiar lo que verá al volver (**🔑 Accesos**).
- **Lo que ve cada quien.**
  - El propietario, en *Accesos de mi unidad*, sigue viendo a su familia, con el chip **⏸ En pausa · unidad rentada**. En *Rentas*, al dar acceso al inquilino, un aviso le dice cuántas personas de su familia quedan en pausa. Al quitarlo o dar de baja la renta, se le dice que su familia recupera el acceso.
  - El familiar en pausa que no tiene otra unidad entra al portal de Condominios y ve **«Tu acceso está en pausa»**, con la unidad y por qué (`portal_mis_accesos_en_pausa()`), en vez de un portal vacío.
- La renta de corto plazo (STR) no pausa a nadie: no hay arrendatario y el propietario no cede la unidad.

## Propuesta para el inquilino

`accesosSugeridosInquilino` (en `src/lib/portalAccesos.ts`):

- Lo del día a día va siempre, porque el inquilino vive en la unidad: amenidades, mantenimiento, visitantes, paquetería, correspondencia, anuncios, mudanza, mascotas y vehículos.
- **Mi Cuenta** (las cuotas del condominio) sólo se propone si en la solicitud `resp_mantenimiento = 'inquilino'`. Las solicitudes sin responsables, de antes de esa función, la conservan.

## RPC

| RPC | Quién | Qué |
|---|---|---|
| `portal_registrar_familiar(…, p_accesos)` | propietario | Alta de siempre (la de 6 argumentos, intacta) + la selección, en la misma transacción. Con inquilino activo y sin selección, hereda la del inquilino. |
| `portal_registrar_inquilino(…, p_accesos)` | propietario | Ídem para el inquilino (nunca `str`). |
| `portal_actualizar_accesos(unidad, cliente, accesos)` | propietario | Cambia la selección. Devuelve `{accesos, familiares_ajustados}`. |
| `portal_accesos_de_unidad(unidad)` | propietario | Suma la columna `accesos` y, desde `20261231002300`, `suspendido_por_renta`. Lista también a la familia en pausa. |
| `portal_mis_accesos_en_pausa()` | residente | Las unidades donde su acceso familiar está en pausa por la renta (`unidad_id`, `unidad`, `proyecto`). |
| `portal_mis_unidades()` | residente | Suma `accesos` (su selección) y `servicio_str` (hay estado STR que **él** puede ver). |
| `portal_str_estado_mes(unidad, 'AAAA-MM')` | propietario, o familiar con `str` | Datos crudos del mes; el cálculo lo hace el front con `resumenMes`. Desde `20261231002600`, también `cargos`: los adicionales y reclamos cobrados en el mes. |

## Cuándo hay STR en una unidad (`portal_unidad_tiene_str`)

- Su solicitud de renta está aprobada como **STR** o **Arrendamiento + STR**, o
- la administradora la lleva en Manejo de Rentas como propiedad de **corto plazo** enlazada a la unidad, con Rentas contratado y encendido en el proyecto.

Con la propiedad en Rentas, el estado trae el desglose, la comisión (contrato de administración por tramos o `comision_pct`), los gastos **a cargo del propietario** y los adicionales y reclamos **cobrados** en el mes (con lo reconocido y su justificación). Sin ella, trae la ocupación y el monto total de cada reserva, y la pantalla lo avisa.

## Lo que el estado STR **no** entrega

Teléfono, email, notas ni fotos de los huéspedes. Tampoco el proveedor ni las notas de los gastos, los gastos que absorbe la administradora ni los contratos de arrendamiento. Entrega una unidad y un mes por llamada.

## Front

- `src/lib/portalAccesos.ts` — catálogo, efectivos, ofrecibles, propuestas y lo que se guarda al editar.
- `src/lib/portalTabs.ts` — `tabsVisiblesPortal(rol, ocultos, plan, accesos)` recorta por la selección.
- `src/components/condominios/tabs/AccesosSelector.tsx` — checklist, chips y modal de edición.
- `AccesosUnidadSection.tsx` (Mi Unidad) y `PortalRentasTab.tsx` (alta y edición del inquilino).
- `src/lib/familiaEnPausa.ts` — cuenta a la familia del propietario con acceso y en pausa. `CondominiosClientPortal.tsx` explica la pausa; `session.ts` envía al familiar en pausa sin otras unidades al portal de Condominios.
- `src/lib/portalServicios.ts` — `modulosDelCliente` (Condominios, Agua, STR) y `unidadConStr`.
- `src/components/app/shell.tsx` — selector superior con N módulos.
- `src/lib/portalStr.ts` + `src/domain/portal/estadoStr.ts` + `src/components/portal/StrClientPortal.tsx` — el estado STR. Usa `resumenMes` y `contenidoEstadoMensual`, los mismos del PDF de Finanzas.

## Pruebas

- `supabase/tests/portal_accesos_str/run.sh`: Postgres real, 51 comprobaciones como cada persona y 10 mutantes. Corre en `coverage.yml`.
- `supabase/tests/portal_accesos_rls/run.mjs`: corre sobre la **cadena completa** de migraciones, con la fábrica de filas de `rls_acciones`. Comprueba:
  - el hueco antes de la migración;
  - 8 personas × 36 objetos: filas de 20 tablas, altas, edición y las 8 RPC;
  - que ninguna política existente cambia y que la migración es idempotente;
  - que la reversión vuelve a la huella de antes;
  - 28 mutantes.
- `supabase/tests/portal_familia_en_pausa/run.mjs`: cadena completa, sobre el escenario de `portal_accesos_rls`. Comprueba:
  - el hueco antes (con inquilino, la familia del dueño entra);
  - la migración idempotente, y que sin el paso que pausa lo existente el post-vuelo la aborta;
  - la matriz de 8 personas × 36 objetos durante la renta (la familia en pausa no llega a nada; los demás, igual) y al terminarla (la familia vuelve exactamente a lo de antes);
  - la vida de una renta con la sesión de cada persona: reactivar a mano, cambiar accesos, alta repetida, familiar nuevo, quitar, fin de la renta, alta y baja por el personal, arrendatario desactivado;
  - que la reversión vuelve a la huella de antes;
  - 11 mutantes.
- `src/__tests__/portalAccesosStrMigracion.test.ts` y `portalFamiliaEnPausaMigracion.test.ts`: guards estáticos.
- `src/lib/__tests__/portalAccesos.test.ts` y `portalStr.test.ts`: reglas puras y cálculo contra los datos de la suite.
- Pantallas: `AccesosUnidadSection.test.tsx`, `PortalRentasTab.inquilino.test.tsx`, `StrClientPortal.test.tsx`, `shell.test.tsx` y `CondominiosClientPortal.modulos.test.tsx`.

## Despliegue

1. **Primero la migración.** El front publicado hoy sigue funcionando con ella: las altas de 6 argumentos siguen ahí, y la columna y las claves nuevas no rompen lecturas por nombre.
2. **Después el front.** El alta nueva siempre manda la selección (la RPC de 7 argumentos) y la pestaña STR llama a `portal_str_estado_mes`. Sin la migración, el alta fallaría y el botón STR no aparecería (`servicio_str` no llega).
3. `20261231002000` (la RLS) puede ir con la anterior o después; no depende del front. `create-charge` lee `unidad_residentes.accesos`: el despliegue de funciones ya espera a las migraciones del mismo commit.
4. Refrescar la huella de producción (`scripts/schema-drift/`) y `database.types.ts`.
5. `20261231002300` (la pausa) va antes o con su front. El front publicado antes lista sólo a los activos: con la migración y sin el front nuevo, la familia en pausa desaparece de *Accesos de mi unidad* hasta que se publique.

## Límites conocidos

- Siguen abiertos a toda membresía activa, como antes:
  - *Mi Unidad*: datos de la unidad y mensajes a la administración.
  - Lo que no es de una pestaña delegable: solicitudes de renta, asambleas y los avisos generales del proyecto (`anuncios_comunidad`).
- Quien registró una mascota o un vehículo puede darlo de baja aunque ya no tenga esa sección (`padron_puede_retirar`). El propietario también puede.
- Lo que la **empresa** apagó en el condominio (`portal_tabs_ocultos`) sigue siendo sólo de pantalla, como antes.
- El portal de **Agua** no cambia: es del titular de la cuenta y no se delega por persona.
- El estado STR no cierra meses, igual que Finanzas. Si la administradora corrige una reserva, cambia también el mes pasado.
