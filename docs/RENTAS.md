# Manejo de Rentas

Migración `20261125000000_rentas_modulo`. Tercer grupo del menú, junto a Manejo Agua y Manejo Condominios: la
**cartera de propiedades en renta de la empresa** —las unidades de sus condominios que se rentan y las propiedades que
administra por fuera—, con sus reservas, contratos e inventario.

## Qué resuelve

Las rentas de corto plazo (STR) sólo existían dentro de un condominio (`reservas_str.project_id` es obligatorio). La
empresa que además administra una casa, un local o una bodega no tenía dónde registrarlos, ni una vista de toda su
cartera, ni dónde llevar lo que hay dentro de cada propiedad.

## Modelo

| Tabla | Qué guarda |
|---|---|
| `rentas_propiedades` | Catálogo a nivel **empresa**. Independiente (`project_id`/`unidad_id` nulos) o **enlazada** a una unidad de un proyecto. Tipo: `corto_plazo`, `largo_plazo`, `local_comercial`, `otro` (+ `tipo_detalle`). Estado operativo: `activa`, `mantenimiento`, `inactiva`. Propietario, características, tarifa base y comisión de administración. |
| `rentas_reservas` | Estancias por noche de propiedades **independientes** de corto plazo. |
| `rentas_contratos` | Renta mensual (largo plazo, locales, otros): inquilino, vigencia (fin vacío = indefinido), renta, depósito, día de pago. **Un solo contrato vigente por propiedad.** |
| `rentas_inventario` | Artículos de cada propiedad: categoría, ambiente, cantidad, estado (`bueno`, `regular`, `danado`, `faltante`), valor, serie, última revisión. |

**Una sola fuente de reservas por propiedad.** Las reservas de una propiedad enlazada a una unidad siguen en
`reservas_str` (ahí viven el check-in, los huéspedes, housekeeping y el portal). Manejo de Rentas las **lee y escribe en
esa misma tabla**: lo que se registra aquí aparece en Condominios › STR y al revés. El trigger rechaza una fila en
`rentas_reservas` para una propiedad enlazada (`RENTAS_RESERVA_ENLAZADA`).

**«Ocupada» no se guarda.** Se deriva: una reserva no cancelada que cubre el día (el día de salida ya no cuenta) o un
contrato vigente dentro de sus fechas. Un contrato vencido sin cerrar no ocupa, y se avisa.

## Servicio y permisos

- `companies.servicio_rentas` (**por defecto apagado**). Es el tercer módulo del plan (ver «Plan y cobro»); lo enciende la
  plataforma en *Empresas › detalle › Módulos › Manejo de Rentas*. Apagado, la RLS de las cuatro tablas no deja leer ni
  escribir (ni a la dueña) y el menú no aparece; los datos se conservan.
- 16 claves RBAC `rentas.<propiedades|reservas|contratos|inventario>.<view|create|edit|delete>`. Dueño y
  administradores tienen acceso completo; al resto se le otorgan en el editor de roles (sección «Rentas»).
- Escribir exige además `.view`. El **Panel** se abre con cualquier `.view`. El catálogo de propiedades lo lee
  cualquiera que vea algún módulo (quien lleva sólo inventario necesita saber de qué propiedad es cada artículo).
- **Alcance por proyecto:** quien está acotado a proyectos ve las propiedades independientes y las enlazadas a *sus*
  proyectos, y sólo las hijas de esas.
- Para escribir reservas de una propiedad enlazada aplica la RLS vigente de `reservas_str` (pestaña STR de
  Condominios); eliminarlas se hace desde allá.

Las tablas hijas cuelgan de la propiedad por llave **compuesta** `(propiedad_id, company_id)`: una fila no puede
colgar de la propiedad de otra empresa.

## Plan y cobro (migración `20261126000000_rentas_tercer_modulo_del_plan`)

Rentas es el **tercer módulo del plan**, igual que Agua y Condominios.

| Módulos | Plan (`billing_plans.code`) | Activación |
|---|---|---|
| Rentas | `rentas_only` | $10 |
| Agua + Rentas | `agua_rentas` | $15 |
| Condominios + Rentas | `condominios_rentas` | $15 |
| Agua + Condominios + Rentas | `suite` | $20 |

(`agua_only`, `condominios_only` y `bundle` no cambian.) Los precios por uso —proyecto adicional $10, unidad del proyecto
principal $1, unidad adicional $0.80— son los mismos en todos los planes. Los planes nuevos heredan los `feature_codes`
del plan equivalente sin Rentas (uno con Condominios conserva `asambleas_digitales`).

- **Una sola tabla módulos → plan:** `plan_code_por_modulos(agua, condominios, rentas)`. La usan el alta de empresa
  (`create_trial_subscription`) y el trigger de los interruptores. Su espejo en el front es `planCodePorModulos`
  (`src/components/superadmin/empresaHelpers.ts`), con una prueba que los compara caso por caso.
- **Los interruptores mueven el plan.** En *Gestión de Empresas › detalle › Módulos*, encender o apagar Agua,
  Condominios o Rentas pasa la suscripción viva al plan de esa combinación (`trg_companies_modulos_plan`) y el total se
  recalcula. Con todos apagados la empresa conserva su último plan. Si la suscripción **ya se factura por Stripe** el
  cambio se rechaza (`MODULOS_PLAN_STRIPE`): repuntar el plan sin cambiar los precios en Stripe duplicaría líneas; ese
  cambio va por el checkout.
- **La empresa no se enciende módulos.** `lock_companies_billing_columns` congela `servicio_agua`,
  `servicio_condominios` y `servicio_rentas` para todo el que no sea la plataforma (antes un dueño podía cambiarlos por
  la API).
- **Las propiedades independientes cuentan como unidades adicionales** (las que no tienen unidad enlazada, y sólo con
  Rentas contratado): entran en `calculate_monthly_total_cents` (a $0.80), en `get_company_usage`, en el panel de
  plataforma y contra `max_units` al registrarlas (`plan_limit_reached`). Una enlazada a una unidad no se cobra dos
  veces.
- **Registro:** la pantalla de alta y `signup-company` aceptan Rentas como módulo; el trial nace en el plan de la
  combinación elegida. La página de precios deja elegir uno o varios módulos (10 / 15 / 20).

Lo que **no** hace: no cambia el plan de ninguna empresa existente hasta que alguien toque sus módulos; no crea precios
en Stripe (los planes nuevos nacen sin `stripe_price_id_*`, como los tres actuales en producción); no toca
`enforce_max_units` (drift declarado), así que el tope al crear una *unidad* sigue contando sólo unidades.

## Finanzas (migración `20261128000000_rentas_finanzas`)

Lleva dentro de la aplicación la hoja de Excel que las administradoras mantienen por apartamento.

- **Conceptos** (`rentas_conceptos`): las columnas del desglose, por empresa, en dos bloques: «Cobro al huésped» y
  «Recibido por el anfitrión». Cada uno suma o resta (`signo`) y entra o no en la base de la comisión
  (`comisionable`). Al contratar Rentas se siembran los 13 de la hoja de Airbnb; la empresa los renombra, reordena,
  desactiva o agrega propios desde **Finanzas › Configurar conceptos**. No se borran.
- **Desglose de una reserva** (`rentas_liquidaciones.importes`: concepto → monto ≥ 0). Una fila por reserva, sea de
  `rentas_reservas` o de `reservas_str` (propiedad enlazada): esta última no se toca. Se captura en el formulario
  de la reserva; al guardar, el `monto_total` de la reserva pasa a ser el «Total recibido». Los totales no se
  almacenan: se calculan con los conceptos vigentes (`totalesDesglose`).
- **Gastos** (`rentas_gastos`): por propiedad y fecha, a cargo del propietario o de la administradora.
- **El mes** (`resumenMes`, puro): el dinero de una reserva va entero al mes en que **entra**; la ocupación cuenta
  las noches que caen en el mes. `acreditado − gastos del propietario = acreditación a recibir en cuenta`. La
  comisión es `comision_pct` de la propiedad sobre los conceptos comisionables (más la renta de contratos): se
  **calcula** y se propone, pero se resta sólo cuando se registra como gasto (ver más abajo, `20261231002600`). Una
  reserva sin desglose aporta su `monto_total`. El test `finanzas.test.ts` reproduce una hoja real (febrero 2026).
- **Pantalla** `/rentas/finanzas`: cartera del mes (una fila por propiedad) y, por propiedad, calendario día por
  día, ocupación, ingresos por concepto, estado del propietario, gastos y PDF del estado mensual. El Panel muestra
  los totales del mes en curso a quien ve Finanzas.
- **Importar reservas**: plantilla Excel/CSV con una columna por concepto activo; una fila con un código de reserva
  que ya existe en la propiedad la actualiza. No lee el CSV de ganancias de Airbnb tal cual.
- **Permisos**: `rentas.finanzas.*` cubre gastos, conceptos y ver el estado mensual. El desglose es parte de la
  reserva: lo escribe quien crea o edita reservas y lo lee Reservas o Finanzas.

## Moneda y carga masiva (migración `20261129000000_rentas_moneda`)

- **Moneda por reserva, gasto y contrato**: columna `moneda` (ISO 4217 en mayúsculas, `USD` por defecto) en
  `rentas_liquidaciones`, `rentas_gastos` y `rentas_contratos`. La de la reserva vive en su ficha de liquidación
  —que sirve a las dos fuentes de reservas—; una reserva sin ficha se considera en USD (`monedaDeReserva`).
- **Sin tipo de cambio**: Finanzas muestra una moneda a la vez (selector, USD por defecto) y avisa cuando el mes
  tiene montos en otras. Una estadía en otra moneda cuenta para la ocupación, no para el dinero. El Panel resume en USD.
- **Carga masiva** desde la pestaña Reservas: la misma plantilla de Finanzas con las columnas `Propiedad` (nombre o
  código; se omite si hay una propiedad filtrada) y `Moneda`. Código de reserva repetido en la misma propiedad = actualización.
  La columna opcional `Proyecto` (nombre del condominio, o «Independiente») distingue propiedades con el mismo nombre en
  proyectos distintos; sin ella, un nombre repetido se rechaza diciendo en qué proyectos está, y un proyecto que no
  coincide rechaza la fila en vez de cargarla en otra propiedad.

## Tendencia

**Finanzas › Tendencia** muestra el desempeño mes a mes de una propiedad o de toda la cartera en los últimos 6, 12 o
24 meses (hasta el mes elegido): acreditado y ocupación por mes en dos gráficas —una medida cada una—, los totales
del periodo (acreditado, ocupación, ingreso por noche ocupada, mejor mes, a pagar a propietarios) y la tabla, desde
la que se salta al detalle de un mes. Es el mismo cálculo de `resumenCarteraMes` repetido por mes (`tendenciaMeses`,
puro), en la moneda elegida. Se alimenta del historial cargado con «Carga masiva».

## La reserva con los datos de la estancia (migración `20261203000000_rentas_reservas_estancia`)

El formulario de reserva de Rentas captura lo mismo que el de la pestaña STR de Condominios:

- **Todas las propiedades**: fecha de reservación, hora estimada de llegada y de salida, y el grupo como adultos /
  niños / bebés (`num_huespedes` sigue siendo el total). Para las independientes son columnas nuevas de
  `rentas_reservas`; para las enlazadas, las de `reservas_str` que ya existían.
- **Fotos del huésped y personas del grupo, en todas las propiedades**, con dos destinos detrás del mismo formulario:
  - *Enlazadas a un condominio*: las columnas `foto_url` / `foto_documento_url` de `reservas_str` y las filas
    `huespedes_str` de la pestaña STR (bucket `condominios-media`, que autoriza por proyecto). Lo capturado en un
    lado se ve en el otro y sirve al control de ingreso.
  - *Independientes* (migración `20261210000000_rentas_huespedes`): `rentas_reservas.foto_url` /
    `foto_documento_url` y la tabla `rentas_huespedes`, con las fotos en el bucket privado `rentas-huespedes`, bajo
    `<empresa>/<propiedad>/`. Lo ve quien ve la reserva; sube quien la crea o edita; sólo se borra lo que ninguna
    reserva ni persona nombra, así que el formulario guarda primero y retira después (`retirarFotosHuespedes`), y
    al cancelar retira lo subido en esa sesión.
- Una persona del grupo que ya registró su ingreso no se quita. Si la reserva se guarda y el grupo falla, se avisa
  aparte y la reserva queda.
- La carga masiva no trae estos campos y no los pisa al actualizar una reserva existente.

## STR es operativo; el dinero vive en Rentas

La pestaña STR de Condominios ya no pide ni muestra montos: sin «Tarifa/noche» ni «Total» en el formulario, sin el
indicador «Ingreso del mes» y sin el monto en la tarjeta de la reserva. Al guardar desde STR los montos no viajan,
así que los que la reserva ya tenga (capturados en Rentas o por carga masiva) se conservan. La tarifa, el total, la
moneda y el desglose se llevan en Manejo de Rentas › Reservas y Finanzas.

Las horas estimadas de llegada y salida se eligen con `HoraSelect` (hora, minutos cada 15, a. m. / p. m.) en los dos
formularios, sin teclado.

## El propietario ve su estado mensual (migración `20261231001900_portal_accesos_por_miembro_y_str`)

Con su unidad en renta de corto plazo, el propietario abre **🏨 STR** en el selector superior del portal y ve el mismo estado mensual que Finanzas genera, con PDF. Lo alimenta `portal_str_estado_mes`, que entrega una unidad y un mes, sin el contacto de los huéspedes y sólo con los gastos a su cargo. El cálculo es el mismo `resumenMes` + `contenidoEstadoMensual`. Detalle en [PORTAL_ACCESOS_Y_STR.md](PORTAL_ACCESOS_Y_STR.md).

## Archivos

| Qué | Dónde |
|---|---|
| Migración | `supabase/migrations/20261125000000_rentas_modulo.sql` |
| Suite SQL (Postgres real, 58 comprobaciones, 5 mutantes) | `supabase/tests/rentas_modulo/` |
| Migración del plan y su suite (46 comprobaciones, 7 mutantes) | `supabase/migrations/20261126000000_rentas_tercer_modulo_del_plan.sql`, `supabase/tests/rentas_plan/` |
| Finanzas y moneda: migraciones y suite (53 comprobaciones, 6 mutantes) | `supabase/migrations/20261128000000_rentas_finanzas.sql`, `20261129000000_rentas_moneda.sql`, `supabase/tests/rentas_finanzas/` |
| Dominio | `src/domain/rentas/` (`logica.ts`, `finanzas.ts` e `importacion.ts` puras; `queries.ts`, `mutations.ts`) |
| Pantallas | `src/components/rentas/` (`RentasSection.tsx` + `tabs/`) |
| Permisos en el front | `src/lib/moduleConfig.ts` (`RENTAS_*`), `src/hooks/usePermissions.ts`, `src/lib/rentasPermissions.ts` |
| Menú y rutas | `Sidebar.tsx` (grupo «Manejo Rentas»), `app/routes.tsx` (`/rentas`, `/rentas/<pestaña>`) |
| Recuperación | `scripts/reversion-rentas-modulo.sql`, `scripts/reversion-rentas-plan.sql`, `scripts/reversion-rentas-finanzas.sql` |
| CI | paso «Rentas — propiedades, reservas, contratos e inventario» en `coverage.yml` |

## Pruebas

```bash
supabase/tests/rentas_modulo/run.sh
supabase/tests/rentas_plan/run.sh
supabase/tests/rentas_finanzas/run.sh
npx vitest run src/domain/rentas src/components/rentas src/hooks/__tests__/usePermissions.rentas.test.ts src/__tests__/rentasModuloMigracion.test.ts src/__tests__/rentasFinanzasMigracion.test.ts
```

## Despliegue

1. Aplicar la migración (`apply-migrations-prod.yml`, aprobación `production-db`). El front tolera publicarse antes:
   `servicio_rentas` se lee en una consulta aparte y, si la columna no existe, el módulo simplemente no aparece.
2. Encender el servicio en cada empresa que lo contrate (panel de plataforma) u
   `UPDATE companies SET servicio_rentas = true WHERE id = …`.
3. Regenerar `database.types.ts` y la huella de producción como en cualquier migración.

## Límites conocidos

- Los montos son informativos: Rentas no genera cargos, cobros ni asientos contables.
- El selector de plan del perfil de la empresa lista todos los planes activos (ahora siete) sin filtrar por sus módulos; cambiar de plan desde ahí no enciende módulos.
- El panel de plataforma refresca sus totales cada 15 minutos: tras mover un interruptor, el detalle de la empresa muestra el plan y el desglose al momento, el listado puede tardar.
- No hay fotos de propiedades ni de artículos.
- Finanzas no cierra meses: el estado mensual se recalcula cada vez; cambiar una reserva, un gasto, el signo de un
  concepto o la comisión de la propiedad cambia también los meses pasados. No registra el pago al propietario.
- El importador de reservas usa su propia plantilla; el CSV de ganancias de Airbnb no se interpreta directamente.
- La comisión es un único porcentaje por propiedad; no hay tramos ni comisión fija por estadía.
- El solape de fechas entre reservas es un aviso, no un bloqueo (igual que en STR).
- `locales_comerciales` y `contratos_arrendamiento` de Condominios no se migran: son registros por proyecto y siguen
  donde están.

## País de procedencia del huésped (migración `20261211000000_reservas_huesped_pais`)

- El formulario de reserva ya **no pide «Monto por noche» ni «Total»**: el total de la reserva sale del desglose de cobro
  («Total recibido»). Una reserva sin desglose queda sin total; al editar una que ya lo tenía (captura anterior o carga
  masiva) se conserva. Las columnas `monto_noche` / `monto_total` siguen existiendo.
- En su lugar se captura el **país de procedencia** con un buscador (`components/shared/PaisSelect`): se escribe parte
  del nombre y se elige de la lista; no acepta texto libre. Se guarda el código ISO 3166-1 alfa-2 en `huesped_pais`,
  tanto en `rentas_reservas` como en `reservas_str` (propiedades enlazadas). El nombre en español lo da
  `domain/shared/paises.ts` vía `Intl.DisplayNames`.
- La lista de reservas muestra bandera y país junto al huésped. La carga masiva acepta la columna opcional `País`
  (nombre en español, alias como «EEUU», o código); vacía no pisa lo guardado, y un país que no se reconoce rechaza la fila.
- La pestaña STR de Condominios captura el mismo dato con el mismo buscador (junto al huésped) y lo muestra en la
  tarjeta de la reserva: es la misma columna `reservas_str.huesped_pais`, así que lo puesto en un lado se ve en el otro.
  La carga masiva de STR acepta la columna opcional `huesped_pais` (migración `20261231000800_str_importar_pais`): la
  pantalla convierte el nombre o alias al código y el servidor rechaza la fila si no queda un código de dos letras.

## Cancelaciones (migración `20261231001100_rentas_cancelacion`)

- Al pasar una reserva a «Cancelada» (desde su fila o desde el formulario) se pide qué pasó con el dinero:
  **se cobró penalización** (cuánto queda a favor), **devolución parcial** (cuánto se devolvió; lo que queda a favor es
  lo cobrado menos lo devuelto, y si la reserva no tiene total se pide también) o **devolución total** (no se acredita nada).
- Se guarda en la ficha de la reserva (`rentas_liquidaciones.cancelacion_tipo / _ingreso / _devuelto`), en la moneda de
  la ficha; un CHECK exige que los tres datos sean coherentes. Volver a otro estado borra lo registrado.
- Finanzas: las canceladas cuentan en el mes en que iban a entrar. Lo que queda a favor es «Ingresos por cancelación»:
  entra en la acreditación del mes y en la base de la comisión. Se muestran cuántas cancelaciones hubo (mosaico y columna
  en la cartera, nota en «Ingresos del mes», línea en el estado del propietario y en el PDF). Una cancelada sin registrar
  no suma nada y se avisa en su fila.
- La pestaña STR de Condominios todavía cancela sin preguntar por el dinero; se puede registrar después desde Rentas.

## Horario de la propiedad (migración `20261231001200_rentas_propiedades_horario`)

- Las propiedades de corto plazo tienen «Hora de check-in» y «Hora de check-out» (`rentas_propiedades.hora_check_in /
  hora_check_out`), elegidas con el mismo selector de horas que la reserva.
- Al registrar una reserva nueva se preseleccionan como hora estimada de llegada y de salida. Si se cambia de propiedad,
  se sigue el horario de la nueva salvo en la hora que el operario ya cambió. Editar una reserva no toca sus horas.
- En una reserva nueva el «Desglose de cobro» aparece abierto.
- La pestaña STR de Condominios todavía no usa este horario.


## Revisiones del inventario (migración `20261231001700_rentas_inventario_revisiones`)

El inventario guardaba de cada artículo su estado y una sola fecha de revisión: cambiarlo desde la tabla pisaba lo
anterior y no dejaba rastro de quién revisó ni de cómo estaba antes. Ahora hay tres cosas en *Rentas › Inventario*, con
una propiedad elegida:

- **Imprimir inventario.** PDF con todo lo asignado a la propiedad, ambiente por ambiente: artículo, categoría, cantidad,
  valor, estado, y una columna de observaciones (en blanco para anotar a mano, o con la nota de la última revisión).
  Lleva líneas de firma «Entrega» y «Recibe»: sirve como acta de entrega o como hoja para llevar a una revisión.
- **Revisar inventario.** La persona recorre la propiedad ambiente por ambiente (pensado para el teléfono) y por cada
  artículo toca cómo lo encontró —Bueno, Regular, Dañado, Faltante—, marca **Necesita reemplazo** y, si quiere, escribe
  qué le pasa. «Lo demás está igual» confirma de un toque lo que no cambió. Al **Terminar revisión** se registra todo
  junto.
- **Historial.** Cada revisión queda con fecha, quién la hizo, cuántos artículos revisó y qué encontró, y su **Acta
  PDF** (cómo estaba cada artículo, cómo quedó, y arriba lo que pide atención).

### Reglas

- **Lo que no se revisa no se toca**: ni cambia de estado ni recibe fecha de revisión nueva. Si quedan pendientes, la
  pantalla avisa cuántos antes de registrar.
- **Todo o nada.** `rentas_inventario_registrar_revision(propiedad, notas, artículos)` crea la revisión, copia los
  artículos y actualiza el inventario en una transacción. Es lo único que escribe el historial: las dos tablas
  (`rentas_inventario_revisiones`, `rentas_inventario_revision_items`) no tienen política de escritura para clientes, así
  que una revisión no se edita, no se borra y no se puede fabricar por la API.
- **Quién revisa**: quien hoy puede cambiar el estado de un artículo —`rentas.inventario.view` + `.edit` sobre una
  propiedad que alcanza—. **Quién lee el historial**: quien lee el inventario.
- **El acta es una copia.** Guarda nombre, ambiente, cantidad y estados de cada artículo; si después el artículo se
  renombra o se elimina, el acta sigue igual. Al eliminar la propiedad se va su historial.
- **Por reemplazar** es independiente del estado. En la tabla aparece como marca «Reemplazar» con su nota, hay un filtro
  y un mosaico con el total, y «Ya se repuso» la quita.
- **El avance se guarda en el dispositivo** mientras se revisa (por empresa y propiedad): cerrar la ventana o perder la
  señal no lo borra. Sólo cuenta lo que se registra al terminar; el borrador no se comparte entre dispositivos.

### Cada cuánto toca

`rentas_propiedades.inventario_revision_dias` (NULL = sin programar). Se elige junto al botón de revisar —cada mes, 2, 3
o 6 meses, o cada año— y requiere `rentas.propiedades.edit`. La pestaña muestra «Próxima revisión», «Toca revisar en N
días» (desde 7 días antes) o «Revisión vencida hace N días», y con «Todas las propiedades» lista a cuáles les toca. Es
un aviso en pantalla; quien quiera recibirlo además por correo lo activa (ver «Aviso por correo», abajo).

### Aviso por correo (migración `20261231002700_rentas_inventario_avisos_correo`)

En el mismo panel, quien puede revisar tiene la casilla **Avisarme por correo cuando toque revisar**. Es de la persona,
no de la propiedad: nace apagada y cada quien la activa para sí.

- **A quién le llega**: a quien la activó y hoy puede revisar (`rentas.inventario.view` + `.edit`, cuenta activa, empresa
  activa y con Rentas), y sólo por las propiedades que alcanza. Si pierde el permiso deja de recibirlos sin desactivar nada.
- **Por cuáles**: propiedades con periodicidad, con artículos y no inactivas cuya revisión ya toca (última + periodicidad
  ≤ hoy, en la zona de la empresa) o que nunca se han revisado.
- **Cuándo**: `pg_cron` corre `enqueue_avisos_revision_inventario()` a diario (13:20 UTC, 07:20 en Guatemala). Un correo
  por persona con lo nuevo, **una vez por cada fecha en que toca**: no insiste cada día si la revisión sigue pendiente.
- **Desde qué cuenta**: la de Gmail de la empresa; si no tiene, la de la plataforma. Sin ninguna, el aviso no se da por
  enviado y sale cuando se conecte una.
- Llega a la dirección con la que la persona entra al sistema. Plantilla `revision_inventario` en `send-email`.

| Qué | Dónde |
|---|---|
| Migración | `supabase/migrations/20261231002700_rentas_inventario_avisos_correo.sql` |
| Suite SQL (32 comprobaciones, 8 mutantes) | `supabase/tests/rentas_inventario_avisos/` |
| Plantilla del correo | `revision_inventario` en `supabase/functions/send-email/logic.ts` |
| Recuperación | `scripts/reversion-rentas-inventario-avisos-correo.sql` |

### Archivos

| Qué | Dónde |
|---|---|
| Migración | `supabase/migrations/20261231001700_rentas_inventario_revisiones.sql` |
| Suite SQL (42 comprobaciones, 7 mutantes) | `supabase/tests/rentas_inventario_revisiones/` |
| Lógica pura | `src/domain/rentas/inventarioRevision.ts` |
| Pantalla | `src/components/rentas/inventario/` (`RevisionesPanel`, `RevisionInventarioModal`, `inventarioPdf`) |
| Recuperación | `scripts/reversion-rentas-inventario-revisiones.sql` |
| CI | paso «Rentas · revisiones del inventario» en `coverage.yml` |
## Contratos de administración y PDF del contrato (migración `20261231001800_rentas_contratos_administracion`)

La pestaña **Contratos** lleva dos tipos (`rentas_contratos.tipo`):

- **Arrendamiento**: lo de siempre. Un inquilino paga una renta mensual. No se admite en una propiedad de corto plazo.
- **Administración**: el contrato de servicios con el **propietario**. Las columnas `inquilino_*` guardan sus datos. No lleva renta, depósito ni día de pago (`renta_mensual = 0` y los otros dos en `NULL`). Fija la **comisión por tramos de fechas** en `comision_tarifas`, con la forma `[{"desde": "AAAA-MM-DD", "pct": n}, …]`. Cada tramo rige desde su fecha hasta la del siguiente; el último, hasta el fin del contrato. Se admite en cualquier tipo de propiedad, también las de corto plazo.

El `CHECK` (`rentas_tarifas_validas`) exige:

- que el primer tramo empiece el día de inicio del contrato;
- que las fechas vayan en orden estricto y no pasen del fin del contrato;
- que el porcentaje esté entre 0 y 100.

Para cambiar el inicio de un contrato hay que mover también el primer tramo; el formulario lo hace solo. Puede haber **un contrato vigente por propiedad y tipo**: una propiedad de largo plazo tiene a la vez su arrendamiento y su contrato de administración.

**Cómo se aplica en Finanzas** (`comisionVigente`, `resumenMes`). Cada partida paga la comisión del tramo que rige en su fecha:

- **Reserva**: su fecha de entrada.
- **Ingreso por cancelación**: la fecha en que la reserva iba a entrar.
- **Renta del mes**: el primer día del mes, o el inicio del arrendamiento si empezó después.

Un contrato cancelado no cuenta. Uno finalizado sigue fijando la comisión de las fechas que cubrió. Si dos contratos cubren la misma fecha, manda el que empezó después. Sin contrato que cubra la fecha, se usa `rentas_propiedades.comision_pct`. Si en un mes rigieron dos tasas, el estado mensual y el PDF dicen «(varias tasas)» y la comisión ya suma cada partida con la suya. El contrato de administración no ocupa la propiedad ni suma renta.

**Finalizar** un contrato de administración que sigue corriendo lo cierra **hoy** (`fecha_fin`) y descarta los tramos que aún no empezaban. Así deja de fijar la comisión de lo que venga.

**PDF del contrato** (los dos tipos), en `documento_url`. Es una ruta en el bucket **privado** `rentas-contratos`, que solo acepta PDF de hasta 20 MiB, bajo `<company_id>/<propiedad_id>/`. Las policies aplican la regla de la RLS de `rentas_contratos`:

- **Ver**: quien ve el contrato.
- **Subir**: quien crea o edita contratos. El archivo se sube antes de guardar.
- **Borrar**: solo un archivo que ningún contrato nombra. El cliente guarda la fila y luego retira lo que sobró.

Si se cambia la propiedad en el formulario, se suelta el PDF ya subido. La suite `supabase/tests/rentas_contratos_admin/run.sh` lo ejerce como cada persona y tiene nueve mutantes.

## La comisión de administración como gasto (migración `20261231002600_rentas_gastos_comision`)

La comisión ya no se descuenta sola del estado del propietario: es un **gasto** más del mes, como las limpiezas, y
el estado queda en **ingresos del mes − gastos a su cargo = Acreditación a recibir en cuenta**.

- `rentas_gastos.categoria` acepta `comision` («Comisión de administración»).
- `resumenMes` sigue **calculando** la comisión (`comision`, con el contrato de administración por tramos o el % de
  la propiedad) y separa la ya registrada (`comisionRegistrada`: gastos `comision` a cargo del propietario en el mes) de
  la que falta (`comisionPorRegistrar`). `pagoPropietario = acreditado − gastosPropietario`.
- **Pantalla:** arriba quedan Ocupación e Ingresos del mes (la gráfica de ingresos toma el ancho que dejaba el estado).
  Abajo, junto a **Gastos del mes**, va el **Estado del propietario**: ingresos, gastos a su cargo por categoría y lo
  que se recibe en cuenta. Si falta registrar la comisión, el estado lo avisa y **Registrar comisión** abre el
  formulario del gasto con el monto calculado.
- El PDF y el portal del propietario muestran lo mismo: la comisión aparece entre los gastos cuando se registra.
- La nota de cobro (abajo) sigue proponiendo la comisión calculada: es el documento con que se cobra.

## Comisiones y servicios: nota de cobro al propietario (migración `20261231002200_rentas_notas_cobro`)

En el corto plazo, el dinero de las plataformas llega a la cuenta del propietario («Acreditación a recibir en cuenta», en Finanzas). La administradora le cobra **aparte** con una **nota de cobro** por propiedad y mes, en la pestaña **Comisiones** (`/rentas/comisiones`). La pestaña usa los permisos de Finanzas.

- **Propuesta:**
  - La comisión del mes: la misma que calcula Finanzas, con el contrato de administración por tramos o el % de la propiedad.
  - Una **limpieza de salida** por cada salida de huésped del mes que no esté cancelada, al precio de la **tarifa de limpieza cobrada en esa reserva** (su desglose: primero el bloque del anfitrión, si no el del huésped; concepto `tarifa_limpieza` o uno que diga «limpieza»; sólo si el desglose está en la moneda de la nota). Si la reserva no la tiene, se usa `rentas_propiedades.tarifa_limpieza`, que se define en Propiedades (solo corto plazo), y si tampoco hay, va en 0 para completarla.
- **El operario puede:**
  - cambiar o quitar líneas;
  - agregar **limpiezas extra** y **servicios adicionales**;
  - agregar notas;
  - recalcular la propuesta.
- **Guardado:** la nota vive en `rentas_notas_cobro`, con `lineas` (jsonb) y `total`.
  - El `CHECK` `rentas_nota_lineas_validas` exige tipo, descripción, cantidad > 0, precio ≥ 0 y monto = round(cantidad × precio, 2).
  - El total debe ser la suma de los montos.
  - La app usa cantidades enteras y calcula en centavos.
- **Flujo** (trigger `rentas_nota_cobro_flujo`):
  - Borrador → **emitida**: recibe el folio correlativo por empresa, NC-0001…, y la fecha de emisión.
  - Emitida → **pagada**, con fecha de pago. Pagada → emitida deshace el pago.
  - Emitida o pagada → **anulada**, que es final.
  - Una nota emitida no cambia de contenido. Solo se borra un borrador. Hay una nota viva por propiedad y mes; si se anula, el mes admite otra.
- **RLS:** las claves de `rentas.finanzas.*`.
  - Ver → `view`.
  - Crear → `create`.
  - Editar, emitir, pagar y anular → `edit`.
  - Borrar un borrador → `delete`.
- **PDF:** se descarga con el folio, el propietario (el del contrato de administración vigente o el de la propiedad), las líneas y el total.

La suite `supabase/tests/rentas_notas_cobro/run.sh` tiene 28 comprobaciones y ocho mutantes.

## Adicionales y reclamos de una reserva (migración `20261231002400_rentas_cargos_reserva`)

Los huéspedes piden **adicionales** que no siempre pagan en el momento (limpieza, early check-in, late check-out, compras, mascota…) y a veces hay que **reclamar** por un daño o un faltante. La pestaña **Adicionales y reclamos** (`/rentas/cargos`, con los permisos de Reservas) los lleva por reserva hasta que se cobran.

- **Registro** (`rentas_cargos_reserva`): propiedad y **reserva** (de `rentas_reservas` o de `reservas_str`, exactamente una), tipo y categoría, descripción, fecha del adicional o del incidente, monto (lo que se cobra o se reclama), moneda (por defecto la del desglose de la reserva), referencia (n.º de caso, recibo) y notas. El trigger `rentas_cargo_reserva_coherente` exige que la reserva sea de esa propiedad.
- **Estados:** pendiente → en proceso → **cobrado** (con fecha de cobro y monto cobrado, que puede ser menor que lo reclamado) o descartado (se ve «Anulado» en un adicional y «Rechazado» en un reclamo). Lo cobrado y lo descartado se pueden reabrir. La lista muestra por defecto lo que sigue **por cobrar**; los filtros dan lo cobrado o todo.
- **Monto reconocido** (migración `20261231002500_rentas_cargos_reconocido`): en un reclamo, lo que la plataforma o el huésped **reconoció** de lo reclamado (entre 0 y el monto reclamado; vacío = sin respuesta todavía) y la **justificación** de ese monto, obligatoria cuando se reconoce menos. Lo que falta por cobrar pasa a ser lo reconocido, el cobro lo propone, y el PDF del propietario muestra «Reclamado X, reconocido Y: justificación».
- **Reporte:** lo **cobrado** entra al estado mensual del propietario en el **mes de la fecha de cobro** (`resumenMes`: `adicionalesCobrados` y `reclamosCobrados`, ya incluidos en «Acreditación del mes»). En el PDF se ven como líneas de ingreso y en una tabla «Adicionales y reclamos cobrados». Lo pendiente no suma nada.
- **Comisión:** cada cargo dice si lo cobrado lleva comisión de administración (`comisionable`). Por defecto, los adicionales sí y los reclamos no. Se aplica el % que regía el día del cobro y también entra en la comisión que propone la nota de cobro.
- **RLS:** ver → `rentas.reservas.view` o `rentas.finanzas.view`; registrar → `rentas.reservas.create`; editar y marcar cobrado → `rentas.reservas.edit` o `rentas.finanzas.edit`; borrar → `rentas.reservas.delete`, y sólo si **no** está cobrado (primero se regresa a pendiente).
- **Portal del propietario** (migración `20261231002600_portal_str_estado_cargos`): `portal_str_estado_mes` trae también los cargos **cobrados** en el mes, con lo reclamado, lo reconocido, la justificación y la reserva (huésped, código, fechas), sin referencia ni notas. El portal los suma con el mismo `resumenMes` y los lista en la tabla «Adicionales y reclamos cobrados», igual que el PDF. Suite: `supabase/tests/portal_str_cargos/run.sh` (16 comprobaciones, cinco mutantes).

La suite `supabase/tests/rentas_cargos_reserva/run.sh` tiene 26 comprobaciones y diez mutantes (aplica las dos migraciones).
