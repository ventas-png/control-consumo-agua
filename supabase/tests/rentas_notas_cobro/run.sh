#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231002200_rentas_notas_cobro.
#
# QUÉ HACE
#   1 · fixture   el de rentas_modulo (esquema mínimo de Supabase con Storage,
#                 RBAC real, unidades, catálogo de permisos)
#   2 · datos     padrón de rentas_modulo + la cuenta de plataforma y ayudas
#   3 · migra     20261125000000 (rentas) y la nuestra DOS veces → idempotente
#   4 · invariantes  assert.sql (A, L, U, F, R), como cada persona
#   5 · mutantes  copias de la migración, cada una sin una compuerta: la suite DEBE fallar
#
# USO:  supabase/tests/rentas_notas_cobro/run.sh
# Requiere initdb/pg_ctl/psql. No toca ningún proyecto remoto: cluster temporal.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
RENT="$RAIZ/supabase/tests/rentas_modulo"
EVID="$RAIZ/supabase/tests/housekeeping_evidencias"
RESP="$RAIZ/supabase/tests/housekeeping_responsable"
STRI="$RAIZ/supabase/tests/str_importacion"
MIGS="$RAIZ/supabase/migrations"
RENTAS="$MIGS/20261125000000_rentas_modulo.sql"
FINANZAS="$MIGS/20261128000000_rentas_finanzas.sql"
NUESTRA="$MIGS/20261231002200_rentas_notas_cobro.sql"

for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/rncdata.XXXX)
SOCK=$(mktemp -d /tmp/rncsock.XXXX)
MUT=$(mktemp /tmp/rncmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55470}

COMO=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  COMO="su postgres -c"
  chmod 755 "$AQUI" "$RENT" "$EVID" "$RESP" "$STRI" 2>/dev/null || true
fi
correr() { if [ -n "$COMO" ]; then su postgres -c "PATH=$PATH $*"; else eval "$*"; fi; }

limpiar() {
  correr "pg_ctl -D $DATA stop -m immediate" >/dev/null 2>&1 || true
  rm -rf "$DATA" "$SOCK" "$MUT"
}
trap limpiar EXIT
if [ -n "$COMO" ]; then chown -R postgres "$DATA" "$SOCK"; chmod 644 "$MUT"; fi

correr "initdb -D $DATA -U postgres --auth=trust" >/dev/null
correr "pg_ctl -D $DATA -o '-p $PUERTO -k $SOCK' -l $DATA/pg.log start" >/dev/null
sleep 2

export PGHOST="$SOCK" PGPORT="$PUERTO" PGUSER=postgres
psql -q -d postgres -c "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;" >/dev/null
BASES=(rnc rncm1 rncm2 rncm3 rncm4 rncm5 rncm6 rncm7 rncm8)
for db in "${BASES[@]}"; do psql -q -d postgres -c "CREATE DATABASE $db" >/dev/null; done

aplicar() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }
huella() { psql -q -At -d "$1" -f "$AQUI/huella.sql"; }
cd "$AQUI"

fixture() {
  aplicar "$1" "$EVID/fixture.sql"
  aplicar "$1" "$RESP/fixture_rbac.sql"
  aplicar "$1" "$STRI/fixture_str.sql"
  aplicar "$1" "$RENT/fixture_rentas.sql"
}
datos() {
  psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i ../housekeeping_responsable/datos.sql
\i ../str_importacion/datos.sql
\i ../rentas_modulo/datos.sql
SQL
}
preparar() {   # $1 = base · $2 = archivo de migración
  fixture "$1"
  datos "$1"
  aplicar "$1" "$RENTAS"
  aplicar "$1" "$FINANZAS"
  aplicar "$1" "$2"
}

echo "── 1/5 · fixture (rentas_modulo: Storage mínimo + RBAC real + unidades) ──"
fixture rnc
echo "  OK    storage.objects con RLS, storage.foldername, user_has_permission vigente"

echo "── 2/5 · datos ─────────────────────────────────────────────────────────"
datos rnc
echo "  OK    padrón de rentas_modulo + cuenta de plataforma"

echo "── 3/5 · rentas_modulo y la migración, DOS veces ───────────────────────"
aplicar rnc "$RENTAS"
aplicar rnc "$FINANZAS"
aplicar rnc "$NUESTRA"
H1=$(huella rnc)
aplicar rnc "$NUESTRA"
H2=$(huella rnc)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d rnc -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
echo "$SALIDA" | sed -n 's/.*NOTICE:  /  /p'
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
echo "  OK    $TOTAL comprobaciones"

echo "── 5/5 · mutantes: sin cada compuerta, la suite debe fallar ────────────"
mutante() {   # $1 = base · $2 = etiqueta · $3 = patrón que se quita · $4 = reemplazo
  grep -qF -- "$3" "$NUESTRA" || { echo "❌ el mutante «$2» no encuentra su línea en la migración: $3"; exit 1; }
  python3 - "$NUESTRA" "$MUT" "$3" "$4" <<'PY'
import sys
src, dst, pat, rep = sys.argv[1:5]
s = open(src, encoding='utf-8').read()
assert s.count(pat) == 1, f'el patrón aparece {s.count(pat)} veces'
open(dst, 'w', encoding='utf-8').write(s.replace(pat, rep, 1))
PY
  preparar "$1" "$MUT"
  if psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$AQUI/assert.sql" >/dev/null 2>&1; then
    echo "❌ el mutante «$2» pasó la suite: la regla no está probada"; exit 1
  fi
  echo "  OK    sin [$2] la suite falla"
}
mutante rncm1 "monto = cantidad × precio"            "OR (v ->> 'monto')::numeric <> round(v_cant * v_precio, 2) THEN"   "THEN"
mutante rncm2 "total = suma de las líneas"          "CONSTRAINT rentas_notas_cobro_total_check CHECK ((total = public.rentas_nota_total(lineas)) IS TRUE),"   ""
mutante rncm3 "una nota se crea en borrador"         "    IF NEW.estado <> 'borrador' THEN"                                 "    IF false THEN"
mutante rncm4 "emitida no cambia de contenido"       "  IF NEW.lineas IS DISTINCT FROM OLD.lineas OR NEW.total IS DISTINCT FROM OLD.total"   "  IF false AND NEW.lineas IS DISTINCT FROM OLD.lineas OR false AND NEW.total IS DISTINCT FROM OLD.total"
mutante rncm5 "una viva por propiedad y mes"         "CREATE UNIQUE INDEX IF NOT EXISTS rentas_notas_cobro_viva_uq"     "CREATE INDEX IF NOT EXISTS rentas_notas_cobro_viva_uq"
mutante rncm6 "sólo se borra en borrador"            "  USING (estado = 'borrador'"                                       "  USING (true"
mutante rncm7 "permiso de Finanzas para crear"       "              AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.create'), false)));"   "              );"
mutante rncm8 "pagada exige fecha de pago"          "AND emitida_en IS NOT NULL AND pagada_en IS NOT NULL)"            "AND emitida_en IS NOT NULL)"

echo
echo "✅ rentas_notas_cobro: notas de cobro al propietario con líneas validadas, correlativo al emitir, inmutables una vez emitidas y RLS de Finanzas"
