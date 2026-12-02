// Evidencia legal (click-wrap) de un usuario FINAL que acaba de crear su cuenta:
// una fila por documento de usuario VIGENTE (Términos + Privacidad; el DPA es
// 'company', no aplica al residente) en `legal_acceptances`, con versión, IP
// real (server-side), user-agent y timestamp.
//
// Best-effort: si falla NO se revierte la cuenta (el usuario consintió y el
// servidor lo validó); se registra el error. Idempotente vía el índice único
// (user_id, doc_type, version, locale).
//
// Extraído de create-cliente-account para compartirlo con portal-invitacion-unidad.

// deno-lint-ignore no-explicit-any
type AdminClient = { from: (table: string) => any }

export async function registrarAceptacionLegal(
  adminClient: AdminClient,
  opts: { userId: string; clientIp: string; userAgent: string | null },
): Promise<void> {
  try {
    const { data: legalDocs, error: legalDocsErr } = await adminClient
      .from('legal_documents')
      .select('doc_type, version')
      .eq('is_current', true)
      .eq('locale', 'es')
      .in('doc_type', ['tos', 'privacy'])
    if (legalDocsErr) {
      console.error('legal_documents lookup failed:', legalDocsErr.message)
      return
    }
    if (!legalDocs || legalDocs.length === 0) {
      console.error('no current legal_documents (es); acceptance not recorded')
      return
    }
    const acceptedAt = new Date().toISOString()
    const rows = (legalDocs as Array<{ doc_type: string; version: string }>).map((d) => ({
      user_id: opts.userId,
      company_id: null,
      doc_type: d.doc_type,
      version: d.version,
      locale: 'es',
      accepted_at: acceptedAt,
      client_ip: opts.clientIp,
      user_agent: opts.userAgent,
    }))
    const { error: legalErr } = await adminClient
      .from('legal_acceptances')
      .upsert(rows, { onConflict: 'user_id,doc_type,version,locale', ignoreDuplicates: true })
    if (legalErr) console.error('legal acceptance insert failed:', legalErr.message)
  } catch (e) {
    console.error('legal acceptance recording error:', e instanceof Error ? e.message : String(e))
  }
}
