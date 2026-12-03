#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231002100_portal_invitaciones_unidad.
#
# QUÉ HACE
#   1 · fixture     padrón de dos empresas, cuatro unidades con propietarios en
#                   cada situación (sin ficha, ficha sin cuenta, ficha con cuenta)
#                   y un enlace viejo en unidades.token_portal; privilegios por
#                   defecto de Supabase para que los REVOKE de la migración cuenten
#   2 · migra       aplica la migración tal como está en el repositorio
#   3 · invariantes assert.sql, como cada persona:
#                     H  los enlaces viejos se migran y token_portal queda vacío
#                     A  emite sólo el staff que administra la unidad
#                     B  la tabla no se escribe a mano; preview/reclamo sólo service_role
#                     C  el preview no expone DPI ni fecha, y distingue cada estado
#                     D  reclamar crea ficha + propietario + perfil y gasta el enlace
#                     E  con ficha existente, los datos se aplican al momento
#                     F  propietario con cuenta → «ya_tiene_cuenta»
#                     G  un DPI ajeno no adopta la ficha de otra persona
#                     V  vencimiento a los 7 días y datos incompletos
#   4 · mutantes    copias de la migración, cada una sin una compuerta: DEBE fallar
#
# USO:  supabase/tests/portal_invitaciones_unidad/run.sh
# Requiere initdb/pg_ctl/psql. No toca ningún proyecto remoto: cluster temporal.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
NUESTRA="$RAIZ/supabase/migrations/20261231002100_portal_invitaciones_unidad.sql"

if [ -n "${PGBIN:-}" ]; then PATH="$PGBIN:$PATH"; else
  for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
fi
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/pinvdata.XXXX)
SOCK=$(mktemp -d /tmp/pinvsock.XXXX)
MUT=$(mktemp /tmp/pinvmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55789}

COMO=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  COMO=1
  chown -R postgres "$DATA" "$SOCK"; chmod 644 "$MUT"
fi
correr() { if [ -n "$COMO" ]; then su postgres -c "PATH=$PATH $*"; else eval "$*"; fi; }

limpiar() {
  correr "pg_ctl -D $DATA stop -m immediate" >/dev/null 2>&1 || true
  rm -rf "$DATA" "$SOCK" "$MUT"
}
trap limpiar EXIT

correr "initdb -D $DATA -U postgres --auth=trust" >/dev/null
correr "pg_ctl -D $DATA -o '-p $PUERTO -k $SOCK' -l $DATA/pg.log -w start" >/dev/null

export PGHOST="$SOCK" PGPORT="$PUERTO" PGUSER=postgres
psql -q -d postgres -c "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;" >/dev/null

aplicar() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }
preparar() {   # $1 = base · $2 = migración a aplicar
  psql -q -d postgres -c "CREATE DATABASE $1" >/dev/null
  aplicar "$1" "$AQUI/fixture.sql"
  aplicar "$1" "$2"
}

echo "── 1/3 · fixture + migración (dos veces: idempotente) ──────────────────"
preparar pinv "$NUESTRA"
echo "  OK    aplicada sobre el padrón de prueba"
# Huella de lo que la migración crea: tabla, índices, policy, grants, cuerpo y
# ACL de sus funciones, y las filas que deja. Re-aplicarla no debe fallar ni
# moverla (un entorno que ya la tiene, p. ej. una preview branch, la vuelve a correr).
HUELLA_SQL="SELECT md5(string_agg(x, '|' ORDER BY x)) FROM (
    SELECT 'idx:' || indexdef FROM pg_indexes WHERE tablename = 'portal_invitaciones_unidad'
    UNION ALL SELECT 'pol:' || policyname || ':' || coalesce(qual, '') FROM pg_policies WHERE tablename = 'portal_invitaciones_unidad'
    UNION ALL SELECT 'acl:' || coalesce(relacl::text, '') FROM pg_class WHERE relname = 'portal_invitaciones_unidad'
    UNION ALL SELECT 'fn:' || p.oid::regprocedure::text || ':' || md5(p.prosrc) || ':' || coalesce(p.proacl::text, '')
      FROM pg_proc p WHERE p.proname LIKE '%invitacion%portal%'
    UNION ALL SELECT 'fila:' || id || ':' || token || ':' || estado || ':' || expires_at FROM public.portal_invitaciones_unidad
    UNION ALL SELECT 'token_portal:' || count(*) FROM public.unidades WHERE token_portal IS NOT NULL
  ) t(x)"
ANTES=$(psql -At -d pinv -c "$HUELLA_SQL")
aplicar pinv "$NUESTRA" || { echo "❌ aplicarla por segunda vez falla: no es idempotente"; exit 1; }
DESPUES=$(psql -At -d pinv -c "$HUELLA_SQL")
[ "$ANTES" = "$DESPUES" ] || { echo "❌ aplicarla por segunda vez cambió el esquema o las filas"; exit 1; }
echo "  OK    por segunda vez: sin error y la misma huella (idempotente)"

echo "── 2/3 · invariantes ───────────────────────────────────────────────────"
set +e
SALIDA=$(psql -v ON_ERROR_STOP=1 -d pinv -f "$AQUI/assert.sql" 2>&1)
CODIGO=$?
set -e
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
echo "$SALIDA" | grep "NOTICE:  OK" | sed 's/.*NOTICE:  /  /'
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
[ "$TOTAL" -eq 18 ] || { echo "❌ esperaba 18 comprobaciones, corrieron $TOTAL"; exit 1; }

echo "── 3/3 · mutantes: sin cada compuerta, la suite debe fallar ────────────"
N=0
mutante() {   # $1 = etiqueta · $2 = texto que se quita · $3 = reemplazo · $4 = cuántas veces aparece
  N=$((N + 1))
  python3 - "$NUESTRA" "$MUT" "$2" "$3" "$4" <<'PY'
import sys
src, dst, pat, rep, veces = sys.argv[1:6]
s = open(src, encoding='utf-8').read()
assert s.count(pat) == int(veces), f'el mutante esperaba {veces} apariciones de «{pat}» y hay {s.count(pat)}'
open(dst, 'w', encoding='utf-8').write(s.replace(pat, rep))
PY
  preparar "pinvm$N" "$MUT"
  if psql -q -v ON_ERROR_STOP=1 -d "pinvm$N" -f "$AQUI/assert.sql" >/dev/null 2>&1; then
    echo "❌ el mutante «$1» pasó la suite: la regla no está probada"; exit 1
  fi
  echo "  OK    sin [$1] la suite falla"
}
mutante "sólo el staff emite" \
  "    RAISE EXCEPTION 'No autorizado para generar el enlace de esta unidad.' USING ERRCODE = '42501';" \
  "    NULL;" 1
mutante "la sesión sin perfil no emite (NULL no es «sí»)" \
  ") IS NOT TRUE THEN" \
  ") IS FALSE THEN" 1
mutante "sólo quien emite lee los tokens" \
  $'USING (\n    public.has_super_admin_access()' \
  $'USING (\n    true OR public.has_super_admin_access()' 1
mutante "reclamo cerrado a authenticated" \
  "REVOKE ALL ON FUNCTION public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date) FROM authenticated;" \
  "" 1
mutante "preview cerrado a anon" \
  "REVOKE ALL ON FUNCTION public.preview_invitacion_portal_unidad(text) FROM anon;" \
  "" 1
mutante "un solo uso" \
  $'  IF v_inv.estado <> \'pendiente\' THEN\n    RETURN jsonb_build_object(\'ok\', false, \'codigo\', v_inv.estado);\n  END IF;' \
  "" 1
mutante "vence a los 7 días" \
  $'    UPDATE public.portal_invitaciones_unidad SET estado = \'vencida\' WHERE id = v_inv.id;\n    RETURN jsonb_build_object(\'ok\', false, \'codigo\', \'vencida\');' \
  "    NULL;" 1
mutante "propietario con cuenta" \
  "    RETURN jsonb_build_object('ok', false, 'codigo', 'ya_tiene_cuenta');" \
  "    NULL;" 1
mutante "DPI ajeno" \
  "    RETURN jsonb_build_object('ok', false, 'codigo', 'dpi_en_uso');" \
  "    NULL;" 1
mutante "token_portal queda vacío" \
  "UPDATE public.unidades SET token_portal = NULL WHERE token_portal IS NOT NULL;" \
  "" 1
mutante "se conserva el DPI que no vino" \
  "cui_dui            = COALESCE(p_cui_dui, cui_dui)," \
  "cui_dui            = p_cui_dui," 1
echo
echo "✅ portal_invitaciones_unidad: el enlace lo emite y lo ve sólo el staff de la"
echo "   unidad, vale 7 días y una sola vez, y al usarse deja al propietario con su"
echo "   ficha al día, su membresía y su perfil del portal; once mutantes rompen la suite."
