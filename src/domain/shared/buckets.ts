// domain/shared/buckets.ts — Nombres de los buckets de Storage.
//
// Viven aparte de `storage.ts` a propósito: ese módulo importa el cliente de
// Supabase (que exige env vars al cargarse), y un componente que solo necesita
// saber DE QUÉ bucket firmar una imagen no tiene por qué arrastrar el cliente.

/** Media general del condominio. Autoriza por PROYECTO (20260603220000). */
export const BUCKET_MEDIA = 'condominios-media'

/**
 * Evidencias de recepción: fotos del sobre y firmas de acuse. Bucket PRIVADO
 * aparte porque el de arriba autoriza por proyecto, y con esa regla cualquier
 * residente del condominio podía leer, sustituir y borrar la firma de acuse de
 * su vecino. Ruta `<project_id>/<pieza_id>/<archivo>`: las policies de
 * 20260831000000 resuelven el permiso a partir de la pieza.
 */
export const BUCKET_EVIDENCIAS = 'recepcion-evidencias'

/**
 * Fotos del marcaje de turno (entrada y salida). Bucket PRIVADO propio, por la
 * misma razón que el de arriba y con más peso: en `condominios-media` cualquier
 * residente del condominio podría descargar la serie de fotos de la cara y la
 * ubicación de cada trabajador. Ruta `<project_id>/<personal_id>/<archivo>`; las
 * policies de 20260908000000 dejan leer al dueño de la foto y a quien administra
 * la asistencia, y no dejan sustituirla a nadie.
 */
export const BUCKET_PRESENCIA = 'presencia-evidencias'

/**
 * Respaldo de contratos de proveedores (PR A). Bucket PRIVADO aparte porque
 * `condominios-media` autoriza por proyecto y cualquier residente con acceso al
 * proyecto podía leer el contrato (importes, contactos). Ruta
 * `<empresa>/<proyecto>/<contrato>/<archivo>`; las policies de
 * 20261020000100 resuelven el permiso desde la FILA del contrato (empresa,
 * proyecto y permiso de la pestaña), y borrar solo se autoriza en borrador.
 */
export const BUCKET_CONTRATOS_RESPALDO = 'contratos-respaldo'

/**
 * Respaldo documental de las solicitudes de ajuste contable. Bucket PRIVADO
 * (20261012000000). Ruta `<empresa>/<solicitud>/<archivo>`: sube quien pidió la
 * solicitud (o quien crea en Contabilidad) mientras está pendiente; lo ve quien
 * ve la solicitud. Sin UPDATE ni DELETE: un respaldo no se sustituye.
 */
export const BUCKET_RESPALDOS_AJUSTE = 'ajustes-respaldos'

/**
 * Evidencia fotográfica de housekeeping (estado de la unidad antes y después del
 * servicio). Bucket PRIVADO propio: `condominios-media` autoriza por proyecto y
 * dejaría a cualquier residente ver el interior de la unidad de su vecino. Ruta
 * `<project_id>/<servicio_id>/<archivo>`; las policies de 20261023000000 resuelven
 * el permiso desde la fila del servicio. Las fotos se depuran a los 90 días
 * (purgar-fotos-registros); el texto del servicio no.
 */
export const BUCKET_HOUSEKEEPING = 'housekeeping-evidencias'

/**
 * Expediente del registro de mascotas y vehículos que el residente envía desde
 * el portal (carnet de vacunación, tarjeta de circulación…). Bucket PRIVADO
 * (20261031000500). Ruta `<unidad_id>/<mascotas|vehiculos>/<fila_id>/<archivo>`:
 * escribe solo quien registró la fila y mientras es borrador; leen quien la
 * registró, el propietario de la unidad y el staff con el permiso del tab.
 */
export const BUCKET_PADRON_DOCS = 'padron-docs'

/**
 * Firmas de las llamadas de atención y sanciones al personal (la del emisor y
 * la de recibido). Bucket PRIVADO (20261115000000). Ruta
 * `<project_id>/<llamada_id>/<archivo>`: lee el empleado dueño de la carta y
 * quien ve el tab; sube quien emite o registra el acuse; nadie sustituye.
 */
export const BUCKET_RRHH_LLAMADAS = 'rrhh-llamadas-atencion'

/**
 * Fotos del inventario de Rentas (20261202000000). Bucket PRIVADO propio porque
 * `condominios-media` autoriza por PROYECTO y una propiedad de Rentas puede no
 * tener proyecto. Ruta `<company_id>/<propiedad_id>/<archivo>.jpg`: la policy
 * aplica la misma regla que la RLS de `rentas_inventario`, y sólo deja borrar
 * una foto que ninguna fila nombra (se guarda la fila primero, se borra después).
 */
export const BUCKET_RENTAS_INVENTARIO = 'rentas-inventario'

/**
 * Fotos del huésped, de su documento y de las personas del grupo en reservas
 * de propiedades INDEPENDIENTES de Rentas (20261210000000). Bucket PRIVADO:
 * son documentos de identidad. Ruta `<company_id>/<propiedad_id>/<archivo>.jpg`;
 * la policy aplica la regla de `rentas_reservas` y sólo deja borrar una foto
 * que ninguna reserva ni persona nombra. Las de propiedades enlazadas siguen en
 * `condominios-media` (carpeta `str_guests`), con las de la pestaña STR.
 */
export const BUCKET_RENTAS_HUESPEDES = 'rentas-huespedes'

/**
 * PDF de los contratos de Rentas (arrendamiento y administración,
 * 20261231001600). Bucket PRIVADO, sólo PDF. Ruta
 * `<company_id>/<propiedad_id>/<archivo>.pdf`; la policy aplica la regla de
 * `rentas_contratos` y sólo deja borrar un archivo que ningún contrato nombra
 * (se guarda la fila primero, se retira después).
 */
export const BUCKET_RENTAS_CONTRATOS = 'rentas-contratos'
