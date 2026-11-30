// Dónde guarda Supabase la sesión (el token) según dónde corre la app.
//
//   - Pestaña del navegador: sessionStorage. La sesión no sobrevive al cierre de
//     la pestaña. Es una decisión de seguridad anterior a este archivo y sigue en
//     pie: una computadora compartida no se queda con la sesión de nadie.
//   - App nativa (Capacitor) y web instalada como app (PWA): localStorage. Ahí
//     sessionStorage se vacía cada vez que el sistema cierra la app —en el
//     teléfono, a cada rato—, y obligaría a escribir correo y contraseña en cada
//     apertura. Quien instala la app en su dispositivo espera lo contrario.
//
// Los dos son SÍNCRONOS, y tiene que seguir siendo así. Aquí hubo un adaptador
// asíncrono sobre @capacitor/preferences y se revirtió: en un iPhone real el
// login se colgaba —el token llegaba, pero `signInWithPassword` nunca resolvía
// porque el guardado de la sesión se quedaba pendiente— y el usuario solo veía
// «la conexión tardó demasiado» a los 20 s.
//
// LO QUE CAMBIA EN LA WEB INSTALADA. En la app nativa el WebView solo carga
// nuestro propio bundle empaquetado; la PWA es la web de siempre, con su CSP y
// su SRI como defensa frente a XSS, y ahora con el token persistente mientras
// la sesión siga abierta. Es el comportamiento por defecto de supabase-js y se
// aceptó a propósito para la app instalada (ver docs/PWA_INSTALACION.md). Lo
// que lo acota: «Cerrar sesión» borra el token, y «Sesiones activas» en Mi
// perfil permite cerrar la de un dispositivo perdido. En una tablet compartida
// (portería) hay que cerrar sesión al cambiar de turno, igual que en la nativa.
//
// La caché de la sesión de la app (lib/authSession.ts: nombre, rol, permisos)
// sigue en sessionStorage en todos los casos: al reabrir se reconstruye desde el
// servidor a partir del token (hooks/auth/useOAuthSession).
import { isNative } from './platform'
import { estaInstalada } from './pwaInstall'

/** `true` donde la sesión debe sobrevivir a cerrar la app: nativa o web instalada. */
export function sesionPersistente(): boolean {
  return isNative() || estaInstalada()
}

/** Almacén (síncrono) que corresponde ahora mismo: persistente o de pestaña. */
export function almacenDeSesion(): Storage {
  return sesionPersistente() ? window.localStorage : window.sessionStorage
}

// Una vez que la página ha sido «app» (nativa o instalada) lo sigue siendo hasta
// recargar. Sin esto, poner la app instalada a pantalla completa (F11, un video)
// —que `estaInstalada()` no cuenta como instalada, a propósito— mandaría las
// lecturas a un sessionStorage vacío y la sesión desaparecería.
let fijadaPersistente = false
function persistenteAhora(): boolean {
  if (!fijadaPersistente && sesionPersistente()) fijadaPersistente = true
  return fijadaPersistente
}

// Claves que supabase-js ha usado en esta página (token, code-verifier…), para
// poder borrarlas de los dos almacenes al cerrar sesión.
const clavesVistas = new Set<string>()

/**
 * Lo que se le pasa a supabase-js. Decide el almacén en cada operación, no una
 * vez al arrancar: al instalar en escritorio, Chrome mueve la pestaña a la
 * ventana de la app SIN recargar, y la sesión que estaba en sessionStorage tiene
 * que pasar a localStorage o moriría al cerrar la ventana. En ese traspaso manda
 * la sesión de la pestaña (la que está en uso), aunque en localStorage quedara
 * un token de una instalación anterior.
 *
 * `removeItem` solo toca el almacén en uso: supabase-js también lo llama por su
 * cuenta (un refresco que falla), y una pestaña no debe llevarse así la sesión
 * de la app instalada, con la que comparte localStorage en Android y en
 * Chrome/Edge de escritorio. Para «Cerrar sesión» está
 * `borrarSesionDeTodosLosAlmacenes`.
 */
export const almacenDeSesionSupabase: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
  getItem(clave) {
    clavesVistas.add(clave)
    if (!persistenteAhora()) return window.sessionStorage.getItem(clave)
    const dePestana = window.sessionStorage.getItem(clave)
    if (dePestana === null) return window.localStorage.getItem(clave)
    window.localStorage.setItem(clave, dePestana)
    window.sessionStorage.removeItem(clave)
    return dePestana
  },
  setItem(clave, valor) {
    clavesVistas.add(clave)
    ;(persistenteAhora() ? window.localStorage : window.sessionStorage).setItem(clave, valor)
  },
  removeItem(clave) {
    clavesVistas.add(clave)
    window.sessionStorage.removeItem(clave)
    if (persistenteAhora()) window.localStorage.removeItem(clave)
  },
}

/**
 * «Cerrar sesión»: borra el token de los DOS almacenes. Desde una pestaña
 * también se lleva el que dejó la app instalada (o una ya desinstalada), para
 * que en un equipo compartido no quede la sesión de nadie. Llamar después de
 * `supabase.auth.signOut()`.
 */
export function borrarSesionDeTodosLosAlmacenes(): void {
  if (typeof window === 'undefined') return
  for (const clave of clavesVistas) {
    window.localStorage.removeItem(clave)
    window.sessionStorage.removeItem(clave)
  }
}

/** Solo para pruebas: olvida que la página fue «app» y las claves vistas. */
export function reiniciarAlmacenDeSesion(): void {
  fijadaPersistente = false
  clavesVistas.clear()
}
