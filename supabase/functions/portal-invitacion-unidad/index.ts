// ============================================================================
// portal-invitacion-unidad — enlace de un solo uso del portal del residente.
// ============================================================================
// Público (sessionless): quien abre /portal/<token> todavía no tiene cuenta. El
// único secreto es el TOKEN (64 hex, emitido por generar_invitacion_portal_unidad),
// más el origin check y el rate limit. No usa RLS: resuelve el token con
// service_role a través de dos RPC que SÓLO service_role puede ejecutar
// (migración 20261231002000).
//
// Acciones:
//   · preview → preview_invitacion_portal_unidad: empresa, unidad y datos para
//               precargar el formulario (sin DPI/NIT/fecha), o el estado del
//               enlace (usada / vencida / revocada / ya_tiene_cuenta / no_encontrada).
//   · claim   → valida el formulario y la contraseña, crea el login en Auth
//               (email_confirm: el enlace lo mandó la administración) y llama a
//               reclamar_invitacion_portal_unidad, que en UNA transacción
//               actualiza/crea la ficha, vincula al propietario, crea app_users
//               y gasta el enlace. Si el RPC rechaza o falla, se borra el login.
//
// Responde SIEMPRE 200 con { error } en los rechazos de negocio, para que
// supabase.functions.invoke entregue el mensaje (un no-2xx lo convierte en un
// FunctionsHttpError genérico). El rate limit sí responde 429/503.
//
// `verify_jwt = false` en config.toml.
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { enforceRateLimit, getClientIp } from '../_shared/rateLimit.ts'
import { getCorsHeaders, validateOrigin } from '../_shared/cors.ts'
import { registrarAceptacionLegal } from '../_shared/legalAcceptance.ts'
import { isDuplicateUserError, validatePassword } from '../accept-invitation/validate.ts'
import { classifyAuthCreateError } from '../create-cliente-account/logic.ts'
import { mensajeCodigo, tokenConFormaValida, validarDatosReclamo } from './logic.ts'

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)
  const json = (data: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const originError = validateOrigin(origin, corsHeaders)
  if (originError) return originError

  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const token = typeof body.token === 'string' ? body.token.trim().toLowerCase() : ''
    const action = body.action === 'claim' ? 'claim' : 'preview'

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } },
    )

    // Rate limit por IP antes de tocar el token (fuerza bruta). El reclamo crea
    // cuentas: tope más bajo y fail-closed (en un endpoint anónimo el contador es
    // el único control; ver _shared/rateLimit.ts).
    const rl = await enforceRateLimit(adminClient, action === 'claim'
      ? { subject: `ip:${getClientIp(req)}`, action: 'portal_invitacion_claim', max: 10, failClosed: true,
          message: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' }
      : { subject: `ip:${getClientIp(req)}`, action: 'portal_invitacion_preview', max: 60, failClosed: true,
          message: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' },
      corsHeaders)
    if (rl) return rl

    if (!tokenConFormaValida(token)) {
      return json({ estado: 'no_encontrada', error: mensajeCodigo('no_encontrada') })
    }

    const { data: preview, error: previewErr } = await adminClient.rpc('preview_invitacion_portal_unidad', { p_token: token })
    if (previewErr || !preview) {
      console.error('[portal-invitacion-unidad] preview falló:', previewErr?.message ?? 'respuesta vacía')
      return json({ error: 'No se pudo verificar el enlace. Intenta de nuevo más tarde.' })
    }
    const estado = (preview as { estado?: string }).estado

    if (action === 'preview') {
      return json(estado === 'valida'
        ? (preview as Record<string, unknown>)
        : { ...(preview as Record<string, unknown>), error: mensajeCodigo(estado) })
    }

    // ── CLAIM ──────────────────────────────────────────────────────────────
    if (estado !== 'valida') return json({ codigo: estado, error: mensajeCodigo(estado) })

    const v = validarDatosReclamo(body)
    if (!v.ok) return json({ error: v.error })
    const datos = v.datos

    const password = typeof body.password === 'string' ? body.password : ''
    const pwError = validatePassword(password)
    if (pwError) return json({ error: pwError })

    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: datos.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: datos.nombre },
    })
    if (createErr || !created?.user) {
      // Misma clasificación que el auto-registro: correo ya registrado y
      // contraseña rechazada por Auth (filtrada / política) tienen su mensaje.
      const clase = classifyAuthCreateError(createErr)
      if (clase.kind === 'duplicate' || isDuplicateUserError(createErr?.message)) {
        return json({
          codigo: 'email_en_uso',
          error: 'Ya existe una cuenta con este correo. Inicia sesión con ella o usa otro correo; si es tuyo, pide a la administración que te vincule la unidad.',
        })
      }
      if (clase.kind === 'weak_password') return json({ error: clase.message })
      console.error('[portal-invitacion-unidad] createUser falló:', createErr?.message)
      return json({ error: 'No se pudo crear la cuenta. Intenta de nuevo.' })
    }
    const userId = created.user.id

    const { data: reclamo, error: reclamoErr } = await adminClient.rpc('reclamar_invitacion_portal_unidad', {
      p_token: token,
      p_user_id: userId,
      p_nombre: datos.nombre,
      p_email: datos.email,
      p_telefono: datos.telefono,
      p_cui_dui: datos.cui_dui,
      p_nit: datos.nit,
      p_fecha_nacimiento: datos.fecha_nacimiento,
    })
    const r = reclamo as { ok?: boolean; codigo?: string } | null
    if (reclamoErr || !r?.ok) {
      // Rollback manual: el login no debe quedar sin perfil (bloquearía el correo).
      const { error: delErr } = await adminClient.auth.admin.deleteUser(userId)
      if (delErr) console.error('[portal-invitacion-unidad] rollback deleteUser falló:', delErr.message)
      if (reclamoErr) {
        console.error('[portal-invitacion-unidad] reclamar falló:', reclamoErr.message)
        return json({ error: 'No se pudo completar el registro. Intenta de nuevo.' })
      }
      return json({ codigo: r?.codigo ?? null, error: mensajeCodigo(r?.codigo) })
    }

    await registrarAceptacionLegal(adminClient, {
      userId,
      clientIp: getClientIp(req),
      userAgent: req.headers.get('user-agent'),
    })

    // El frontend usa el correo para signInWithPassword y dejar la sesión lista.
    return json({ success: true, email: datos.email })
  } catch (err) {
    console.error('[portal-invitacion-unidad] error:', err)
    return json({ error: 'Error inesperado. Intenta de nuevo.' }, 500)
  }
})
