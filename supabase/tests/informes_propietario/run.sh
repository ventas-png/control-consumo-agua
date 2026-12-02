#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231001500_informes_propietario.
#
# QUÉ HACE
#   1 · fixture     padrón de tres empresas (una suspendida), helpers de identidad
#                   y el andamiaje de plataforma; net.http_post anota en vez de salir
#   2 · migra       aplica la migración tal como está en el repositorio
#   3 · invariantes assert.sql, como cada persona:
#                     A  la configuración es sólo del principal de SU empresa
#                     B  los correos extra tienen forma de correo (también por la API)
#                     C  el registro de envíos se lee, no se escribe
#                     D  bucket privado           E  despacho sólo de service_role
#                     F  cuándo se pide el informe (zona horaria, ventana, reintento)
#   4 · mutantes    copias de la migración, cada una sin una compuerta: DEBE fallar
#
# USO:  supabase/tests/informes_propietario/run.sh
# Requiere initdb/pg_ctl/psql. No toca ningún proyecto remoto: cluster temporal.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
NUESTRA="$RAIZ/supabase/migrations/20261231001500_informes_propietario.sql"

if [ -n "${PGBIN:-}" ]; then PATH="$PGBIN:$PATH"; else
  for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
fi
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/infpropdata.XXXX)
SOCK=$(mktemp -d /tmp/infpropsock.XXXX)
MUT=$(mktemp /tmp/infpropmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55611}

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

echo "── 1/3 · fixture + migración ───────────────────────────────────────────"
preparar infprop "$NUESTRA"
echo "  OK    aplicada sobre el padrón de prueba"

echo "── 2/3 · invariantes ───────────────────────────────────────────────────"
set +e
SALIDA=$(psql -v ON_ERROR_STOP=1 -d infprop -f "$AQUI/assert.sql" 2>&1)
CODIGO=$?
set -e
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
echo "$SALIDA" | grep "NOTICE:  OK" | sed 's/.*NOTICE:  /  /'
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
[ "$TOTAL" -eq 15 ] || { echo "❌ esperaba 15 comprobaciones, corrieron $TOTAL"; exit 1; }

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
  preparar "infpropm$N" "$MUT"
  if psql -q -v ON_ERROR_STOP=1 -d "infpropm$N" -f "$AQUI/assert.sql" >/dev/null 2>&1; then
    echo "❌ el mutante «$1» pasó la suite: la regla no está probada"; exit 1
  fi
  echo "  OK    sin [$1] la suite falla"
}
mutante "sólo el principal"            "AND (SELECT public.is_company_owner()))"             ")"            5
mutante "forma de correo"              "OR array_to_string(correos_extra, ',') ~"            "OR true OR array_to_string(correos_extra, ',') ~" 1
mutante "despacho cerrado a clientes"  "FROM PUBLIC, anon, authenticated;"                   "FROM anon;"   1
mutante "ventana de reintento"         "CONTINUE WHEN v_hoy - v_hasta >= v_gracia;"          ""             1
mutante "un fallo se reintenta"        "AND e.estado <> 'fallido'"                           ""             1
mutante "zona horaria de la empresa"   "v_hoy := (p_ahora AT TIME ZONE r.timezone)::date;"   "v_hoy := (p_ahora AT TIME ZONE 'UTC')::date;" 1
mutante "empresa suspendida"           "AND c.suspended_at IS NULL"                          ""             1
echo
echo "✅ informes_propietario: la configuración y los envíos son del principal de cada empresa, y el cron pide cada periodo cerrado una sola vez"
