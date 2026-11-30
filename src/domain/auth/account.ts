// domain/auth/account.ts — Escrituras del flujo de cuenta/credenciales. T7/PR3:
// alta de cliente / empresa (edge), onboarding OAuth (edge), recuperación y
// cambio de contraseña, y sign-out. El armado del payload se queda en la UI;
// aquí sólo baja el acceso a Supabase (auth + functions). Devuelve `{ error }`
// mapeado a `string` (la convención del dominio) para que la UI no toque tipos
// de supabase.
import { reportDegradedQuery } from '../queryFetch'
import { extractFunctionError } from '../functionError'
import { supabase } from '../../lib/supabase'
import { clearSession } from '../../lib/authSession'
import { borrarSesionDeTodosLosAlmacenes } from '../../lib/authStorage'
import { queryClient } from '../queryClient'

/** Respuesta común de las Edge Functions de cuenta. */
export interface AccountFnResult {
  success?: boolean
  error?: string
}

export interface CreateClienteAccountPayload {
  full_name: string
  email: string
  cui_dui: string
  fecha_nacimiento: string
  password: string
  legal_accepted: boolean
}

/**
 * Alta de cuenta de cliente vía el edge `create-cliente-account` (verifica la
 * identidad contra `clientes` y crea el auth user + app_users). Devuelve
 * `{ data, error }`.
 */
export async function createClienteAccount(
  payload: CreateClienteAccountPayload,
): Promise<{ data: AccountFnResult | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('create-cliente-account', { body: payload })
  // El body `{ error }` se extrae del FunctionsHttpError: `error.message` sería
  // siempre "Edge Function returned a non-2xx status code". Importa en los dos
  // status que este endpoint devuelve de verdad — 429 del rate limit y 503
  // cuando el contador cae (es fail-closed por ser anónimo) —, donde el mensaje
  // real le dice al usuario que reintente en un rato.
  return {
    data: (data as AccountFnResult) ?? null,
    error: error ? await extractFunctionError(error) : null,
  }
}

export interface SignupCompanyPayload {
  email: string
  password: string
  full_name: string
  company_name: string
  phone?: string
  /** Moneda de cobro de la empresa (ISO 4217 minúsculas, ej. 'gtq'). */
  default_currency?: string
  servicio_agua: boolean
  servicio_condominios: boolean
  /** Manejo de Rentas (tercer módulo del plan). Opcional: ausente = no contratado. */
  servicio_rentas?: boolean
  legal_accepted: boolean
}

/**
 * Alta de empresa (self-serve) vía el edge `signup-company`: crea la company +
 * owner + flags de servicio. Devuelve `{ data, error }`.
 */
export async function signupCompany(
  payload: SignupCompanyPayload,
): Promise<{ data: AccountFnResult | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('signup-company', { body: payload })
  // Igual que create-cliente-account: sin esto, el 429/503 del rate limit llega
  // a la UI como la cadena genérica del SDK. Ver domain/functionError.ts.
  return {
    data: (data as AccountFnResult) ?? null,
    error: error ? await extractFunctionError(error) : null,
  }
}

export interface CompleteOAuthOnboardingPayload {
  cui_dui: string
  fecha_nacimiento: string
  /** Solo cuando el proveedor no entregó nombre (Apple lo manda una sola vez). */
  full_name?: string
  /** Solo cuando Apple ocultó el correo (@privaterelay.appleid.com): el registrado en la empresa. */
  email_cliente?: string
}

/**
 * Completa el onboarding de un usuario que entró por OAuth (Google o Apple): valida
 * identidad y vincula el `cliente`. Devuelve `{ data, error }`.
 */
export async function completeOAuthOnboarding(
  payload: CompleteOAuthOnboardingPayload,
): Promise<{ data: AccountFnResult | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('complete-oauth-onboarding', { body: payload })
  return { data: (data as AccountFnResult) ?? null, error: error?.message ?? null }
}

/** Solicita el correo de recuperación de contraseña (redirectTo lo arma la UI). */
export async function requestPasswordReset(
  email: string,
  redirectTo: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  return { error: error?.message ?? null }
}

/** Cambia la contraseña del usuario de la sesión de recuperación activa. */
export async function updatePassword(newPassword: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  return { error: error?.message ?? null }
}

/** ¿Hay una sesión activa? (la página de reset la usa para validar el token de recovery). */
export async function hasActiveSession(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession()
  return !!session
}

/** Cierra la sesión local (sign-out simple). */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
  borrarSesionDeTodosLosAlmacenes()
}

/** Cierra TODAS las sesiones del usuario (tras cambiar la contraseña). */
export async function signOutGlobal(): Promise<void> {
  await supabase.auth.signOut({ scope: 'global' })
  borrarSesionDeTodosLosAlmacenes()
}

/** Proveedor de auth del usuario actual ('email' | 'google' | …); undefined si no hay sesión. */
export async function fetchCurrentAuthProvider(): Promise<string | undefined> {
  const { data, error } = await supabase.auth.getUser()
  reportDegradedQuery('auth.fetchCurrentAuthProvider', error)
  return data.user?.app_metadata?.provider as string | undefined
}

/** Reautentica con email + contraseña (verifica la contraseña actual antes de un cambio sensible). */
export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return { error: error?.message ?? null }
}

/**
 * Solicita el cambio de email del usuario (Supabase envía verificación al nuevo
 * correo). Devuelve el mensaje de error CRUDO para que la UI lo clasifique
 * (rate limit / email en uso / genérico).
 */
export async function updateUserEmail(
  newEmail: string,
  emailRedirectTo: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.updateUser({ email: newEmail }, { emailRedirectTo })
  return { error: error?.message ?? null }
}

/**
 * Actualiza el nombre visible (`full_name`) del usuario en `app_users`. El caller
 * pasa el valor ya saneado (p.ej. trim). Devuelve `{ error }` mapeado a string.
 */
export async function updateAppUserName(
  userId: string,
  fullName: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('app_users')
    .update({ full_name: fullName })
    .eq('id', userId)
  return { error: error?.message ?? null }
}

// ── Eliminación de la propia cuenta (App Store 5.1.1 v / Google Play «Account deletion») ─────────────────────────────────────────────────
// Edge `delete-own-account`: el objetivo es siempre quien llama (su JWT). La UI primero PREVISUALIZA (dry_run) para avisar de las
// consecuencias —p. ej. «eres el único propietario: la empresa quedará suspendida»— y recibir los 409 del servidor ANTES de pedir la
// contraseña, y después confirma con la palabra exacta. Los mensajes del servidor se extraen del cuerpo `{ error }` (functionError.ts): el
// 409 del único propietario con equipo explica qué hacer y es justo lo que la persona tiene que leer.

/** Palabra que el servidor exige en `confirm` (CONFIRM_WORD de supabase/functions/delete-own-account/validate.ts). */
export const DELETE_OWN_ACCOUNT_CONFIRM_WORD = 'ELIMINAR'

export interface DeleteOwnAccountPreview {
  /** `true` cuando la persona es el único propietario de su empresa y ésta quedará suspendida junto con su cuenta. */
  suspendeEmpresa: boolean
}

/** Evalúa las compuertas del borrado propio SIN borrar nada. Devuelve `{ data, error }`; el error trae el mensaje real del servidor. */
export async function previewDeleteOwnAccount(): Promise<{ data: DeleteOwnAccountPreview | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('delete-own-account', { body: { dry_run: true } })
  if (error) return { data: null, error: await extractFunctionError(error) }
  const body = (data as { suspende_empresa?: boolean } | null) ?? null
  return { data: { suspendeEmpresa: body?.suspende_empresa === true }, error: null }
}

/** Elimina definitivamente la cuenta de la sesión actual. `confirmacion` debe ser la palabra exacta; el servidor la vuelve a comprobar. */
export async function deleteOwnAccount(confirmacion: string): Promise<{ error: string | null }> {
  const { error } = await supabase.functions.invoke('delete-own-account', { body: { confirm: confirmacion } })
  return { error: error ? await extractFunctionError(error) : null }
}

/**
 * Tras un borrado con éxito la identidad ya no existe en auth, así que el signOut remoto puede responder 401/403: se ignora. Lo que importa
 * es limpiar TODO rastro local (misma lista que el logout de useAuth: sesión guardada, caché de React Query y Cache Storage del SW) y
 * recargar en el inicio, para que el shell arranque sin estado. `redirigir` se inyecta para poder probarlo sin navegar.
 */
export async function signOutAfterOwnAccountDeleted(
  redirigir: (url: string) => void = (url) => window.location.replace(url),
): Promise<void> {
  try {
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    // la identidad ya no existe; el rastro local se limpia igual
  }
  borrarSesionDeTodosLosAlmacenes()
  clearSession()
  queryClient.clear()
  if (typeof caches !== 'undefined') {
    await Promise.all(['supabase-rest', 'supabase-storage'].map((n) => caches.delete(n).catch(() => false)))
  }
  redirigir('/')
}
