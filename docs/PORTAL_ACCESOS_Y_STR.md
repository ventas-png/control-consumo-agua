# Portal del residente: qué ve cada persona y el estado mensual STR

Migración `20261231001900_portal_accesos_por_miembro_y_str`. Reversa: `scripts/reversion-portal-accesos-str.sql`.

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
| `portal_accesos_de_unidad(unidad)` | propietario | Suma la columna `accesos`. |
| `portal_mis_unidades()` | residente | Suma `accesos` (su selección) y `servicio_str` (hay estado STR que **él** puede ver). |
| `portal_str_estado_mes(unidad, 'AAAA-MM')` | propietario, o familiar con `str` | Datos crudos del mes; el cálculo lo hace el front con `resumenMes`. |

## Cuándo hay STR en una unidad (`portal_unidad_tiene_str`)

- Su solicitud de renta está aprobada como **STR** o **Arrendamiento + STR**, o
- la administradora la lleva en Manejo de Rentas como propiedad de **corto plazo** enlazada a la unidad, con Rentas contratado y encendido en el proyecto.

Con la propiedad en Rentas, el estado trae el desglose, la comisión (contrato de administración por tramos o `comision_pct`) y los gastos **a cargo del propietario**. Sin ella, trae la ocupación y el monto total de cada reserva, y la pantalla lo avisa.

## Lo que el estado STR **no** entrega

Teléfono, email, notas ni fotos de los huéspedes. Tampoco el proveedor ni las notas de los gastos, los gastos que absorbe la administradora ni los contratos de arrendamiento. Entrega una unidad y un mes por llamada.

## Front

- `src/lib/portalAccesos.ts` — catálogo, efectivos, ofrecibles, propuestas y lo que se guarda al editar.
- `src/lib/portalTabs.ts` — `tabsVisiblesPortal(rol, ocultos, plan, accesos)` recorta por la selección.
- `src/components/condominios/tabs/AccesosSelector.tsx` — checklist, chips y modal de edición.
- `AccesosUnidadSection.tsx` (Mi Unidad) y `PortalRentasTab.tsx` (alta y edición del inquilino).
- `src/lib/portalServicios.ts` — `modulosDelCliente` (Condominios, Agua, STR) y `unidadConStr`.
- `src/components/app/shell.tsx` — selector superior con N módulos.
- `src/lib/portalStr.ts` + `src/domain/portal/estadoStr.ts` + `src/components/portal/StrClientPortal.tsx` — el estado STR. Usa `resumenMes` y `contenidoEstadoMensual`, los mismos del PDF de Finanzas.

## Pruebas

- `supabase/tests/portal_accesos_str/run.sh`: Postgres real, 51 comprobaciones como cada persona y 10 mutantes. Corre en `coverage.yml`.
- `src/__tests__/portalAccesosStrMigracion.test.ts`: guard estático (aislamiento de las RPC, sin contacto de huéspedes).
- `src/lib/__tests__/portalAccesos.test.ts` y `portalStr.test.ts`: reglas puras y cálculo contra los datos de la suite.
- Pantallas: `AccesosUnidadSection.test.tsx`, `PortalRentasTab.inquilino.test.tsx`, `StrClientPortal.test.tsx`, `shell.test.tsx` y `CondominiosClientPortal.modulos.test.tsx`.

## Despliegue

1. **Primero la migración.** El front publicado hoy sigue funcionando con ella: las altas de 6 argumentos siguen ahí, y la columna y las claves nuevas no rompen lecturas por nombre.
2. **Después el front.** El alta nueva siempre manda la selección (la RPC de 7 argumentos) y la pestaña STR llama a `portal_str_estado_mes`. Sin la migración, el alta fallaría y el botón STR no aparecería (`servicio_str` no llega).
3. Refrescar la huella de producción (`scripts/schema-drift/`) y `database.types.ts`.

## Límites conocidos

- La selección decide **qué secciones muestra el portal**. Las políticas de cada tabla siguen abriendo los datos de la unidad a toda membresía activa (`mis_unidades_ids`), como antes. Ocultar *Mi Cuenta* no impide leer las cuotas con la API.
- El portal de **Agua** no cambia: es del titular de la cuenta y no se delega por persona.
- El estado STR no cierra meses, igual que Finanzas. Si la administradora corrige una reserva, cambia también el mes pasado.
