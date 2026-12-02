# Informe para el propietario

Un PDF periódico con el comportamiento de cada proyecto, que llega solo al correo del propietario de la empresa.

Migración `20261231001500_informes_propietario` · función de borde `informe-proyectos` · tarjeta **Empresa › Informe
para el propietario**.

## Qué recibe el propietario

Un correo con un enlace de descarga (caduca en 7 días) a **un solo PDF**:

1. **Portada**: totales de la empresa por moneda (facturado, cobrado, por cobrar) y una fila por proyecto.
2. **Una sección por proyecto** con «lo más relevante» y un bloque por cada módulo activo en ese proyecto:

| Bloque | Qué trae |
|---|---|
| Agua | Lecturas tomadas, contadores activos sin lectura, consumo y su variación contra el periodo anterior, facturado, cobrado, por cobrar y recibos en mora. |
| Condominio | Cuotas emitidas, cobrado, por cobrar, cuotas morosas y unidades con deuda; tickets, solicitudes y reclamos, reservas de amenidades, visitantes, paquetes y rondas. |
| Rentas | Propiedades, estadías que iniciaron, ocupación, cancelaciones y lo acreditado por moneda. |
| Actividad del equipo | Acciones registradas en la bitácora: por persona, por módulo y por tipo. |

3. Si las hay, una sección **«Empresa · sin proyecto asignado»** con las propiedades en renta independientes y las
   acciones de la bitácora que no cuelgan de un proyecto.

El PDF no va adjunto: el mensaje que arma `send-email` es sólo HTML. Pasado el enlace, el informe sigue disponible en
la tarjeta («Ver PDF»).

## Cómo se configura

*Empresa › Informe para el propietario* — sólo la ve el propietario.

- **Frecuencia**: apagado, semanal (lunes a domingo anteriores) o mensual (mes calendario anterior). **Nace apagado**
  en todas las empresas: nadie recibe correos por el hecho de desplegar esto.
- **Correos adicionales**: hasta 10, además del correo del propietario (que siempre lo recibe).
- **Enviar ahora**: genera el informe del último periodo cerrado sin esperar al cron. Uno cada 2 minutos por empresa.

## Cuándo se envía

`pg_cron` corre `dispatch_informes_propietario()` todos los días a las 12:10 UTC (06:10 en Guatemala). Por cada
empresa activa con el informe encendido pide el periodo recién cerrado si aún no se entregó:

| Frecuencia | Periodo | Se intenta |
|---|---|---|
| Mensual | mes calendario anterior | del día 1 al 5 |
| Semanal | lunes a domingo anteriores | de lunes a miércoles |

La ventana es para **reintentar**: si un día la función falla queda un envío `fallido` y al día siguiente se vuelve a
pedir. Un periodo `enviado` o `sin_correo` por el cron no se repite. «Hoy» se mide en `companies.timezone`.

## De dónde sale cada cifra

Los criterios son los que ya usa la aplicación, para que el informe y las pantallas coincidan.

| Cifra | Criterio |
|---|---|
| Facturado (Agua) | Suma de `monto_calculado` (o `total_a_pagar` si falta) de las lecturas del periodo. Igual que el resumen por proyecto del panel. Sin IVA ni mora. |
| Emitido (Condominio) | Suma de `monto` de las cuotas creadas en el periodo. |
| Cobrado | Pagos en estado `verificado` o `aplicado` creados en el periodo. De recibo → Agua; de cuota o cargo adicional → Condominio. |
| Por cobrar | **Foto al momento de generar**, no del periodo: recibos en `pendiente`/`mora` (total − pagado) y cuotas en `pendiente`/`moroso`. |
| Consumo | Suma de `consumo` de las lecturas; se compara contra el periodo anterior de igual tamaño. |
| Rentas | Espejo de `resumenMes`: el dinero de una reserva cuenta entero en el periodo en que entra; la ocupación, por noches. La renta de contratos sólo entra en el informe mensual. |
| Actividad | `bitacora_acciones` del periodo. Sólo acciones de personas: los procesos automáticos no escriben ahí, y los cobros tampoco (viven en `audit_log`). |

- **Las anuladas no cuentan** (`factura_estado` / `cuota_estado` = `anulada`), aunque su estado antiguo siga abierto.
- **Las monedas no se mezclan**: no hay tipo de cambio en el sistema, así que hay un total por moneda. Si en un
  proyecto Agua y Condominio usan monedas distintas, la fila de la portada muestra sólo Agua.
- Los cortes de fecha se hacen en la zona horaria de la empresa: una lectura de las 19:00 del día 31 es del 31.

## Quién puede qué

| | Propietario | Administrador | Otros | Plataforma |
|---|---|---|---|---|
| Ver y cambiar la configuración | ✅ su empresa | ❌ | ❌ | ✅ |
| Ver los envíos y descargar el PDF | ✅ su empresa | ❌ | ❌ | ✅ |
| Pedir «Enviar ahora» | ✅ su empresa | ❌ | ❌ | ✅ |

Lo hacen cumplir la RLS de las dos tablas y el 403 de la función de borde, no la pantalla. El administrador queda
fuera a propósito: el informe trae cobranza de toda la empresa y la actividad de los propios administradores.

Los PDF viven en el bucket privado `informes-propietario`, **sin políticas para clientes**: sólo entra `service_role`
y se descarga con un enlace firmado. No se reutiliza `report-attachments` porque ese lo lee cualquier persona de la
empresa.

## Desde qué cuenta sale el correo

De la cuenta de Gmail de la empresa si tiene una conectada (*Empresa › Configuración de Correo*); si no, de la cuenta
de la plataforma. Si no hay ninguna de las dos, o ningún destinatario tiene correo válido, el PDF se genera igual y el
envío queda como **«Generado, sin enviar»** con el motivo: se puede descargar desde la tarjeta.

## Requisitos de despliegue

1. Aplicar la migración (flujo normal de `apply-migrations-prod`).
2. Desplegar la función `informe-proyectos` y `send-email` (trae la plantilla `informe_proyectos`); ambos van en
   `deploy-functions.yml`.
3. Los secretos del vault `edge_function_url` y `service_role_key` — **los mismos** que ya usan los reportes
   guardados y la conciliación de pagos (ver `docs/SAVED_REPORTS_SCHEDULE.md`). Sin ellos el cron devuelve 0 con un
   `NOTICE` y no rompe; «Enviar ahora» funciona igual porque no pasa por el cron.
4. Tras desplegar, recapturar `scripts/schema-drift/huella-produccion.json` y regenerar `database.types.ts`.

## Operación

```sql
-- ¿Corrió el cron?
SELECT status, start_time, return_message FROM cron.job_run_details d JOIN cron.job j USING (jobid)
 WHERE j.jobname = 'informes_propietario_diario' ORDER BY start_time DESC LIMIT 7;

-- Últimos informes y por qué falló alguno
SELECT c.nombre, e.periodo_tipo, e.periodo_desde, e.origen, e.estado, e.error, e.created_at
  FROM informes_propietario_envios e JOIN companies c ON c.id = e.company_id ORDER BY e.created_at DESC LIMIT 20;

-- Probar el despacho a mano (pide lo que tocaría hoy)
SELECT public.dispatch_informes_propietario();
```

Detener los envíos, apagar una empresa o revertir todo: `scripts/reversion-informes-propietario.sql`.

## Límites conocidos

- El informe se arma leyendo las filas del periodo y sumando en la función. Con más de 200 000 filas de una tabla en
  un proyecto se corta con error en vez de entregar un informe incompleto.
- Los pagos sin `project_id` y las lecturas sin `project_id` no entran en ningún proyecto.
- La actividad depende de la bitácora, que no cubre las tablas de dinero.
- No hay tendencia de varios periodos ni gráficas de evolución: compara sólo contra el periodo anterior.

## Archivos

| Qué | Dónde |
|---|---|
| Migración | `supabase/migrations/20261231001500_informes_propietario.sql` |
| Suite SQL (Postgres real, 15 comprobaciones, 7 mutantes) | `supabase/tests/informes_propietario/` |
| Función de borde | `supabase/functions/informe-proyectos/` — `index.ts` (E/S), `logic.ts` (periodo y cifras), `render.ts` (maquetación), `pdf.ts` (escritor de PDF sin dependencias) |
| Plantilla del correo | `informe_proyectos` en `supabase/functions/send-email/logic.ts` |
| Pantalla | `src/components/empresa/InformePropietarioConfig.tsx`, `src/domain/empresa/informePropietario.ts` |
| Recuperación | `scripts/reversion-informes-propietario.sql` |
| CI | paso «Informe para el propietario» en `coverage.yml`; `edge-tests.yml` cubre la función |

## Pruebas

```bash
supabase/tests/informes_propietario/run.sh
npx vitest run supabase/functions/informe-proyectos supabase/functions/send-email \
  src/domain/empresa/__tests__/informePropietario.test.ts src/components/empresa/__tests__/InformePropietarioConfig.test.tsx
```
