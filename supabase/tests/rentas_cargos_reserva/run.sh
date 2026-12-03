#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231002400_rentas_cargos_reserva
# y 20261231002500_rentas_cargos_reconocido.
#
# QUÉ HACE
#   1 · fixture   el de rentas_modulo (esquema mínimo de Supabase con Storage,
#                 RBAC real, unidades, catálogo de permisos)
#   2 · datos     padrón de rentas_modulo + la cuenta de plataforma y ayudas
#   3 · migra     20261125000000 (rentas) y las nuestras DOS veces → idempotente
#   4 · invariantes  assert.sql (A, C, E, R), como cada persona
#   5 · mutantes  copias de la migración, cada una sin una compuerta: la suite DEBE fallar
#
# USO:  supabase/tests/rentas_cargos_reserva/run.sh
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
NUESTRA="$MIGS/20261231002400_rentas_cargos_reserva.sql"
SEGUNDA="$MIGS/20261231002500_rentas_cargos_reconocido.sql"

for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/rcrdata.XXXX)
SOCK=$(mktemp -d /tmp/rcrsock.XXXX)
MUT=$(mktemp /tmp/rcrmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55803}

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
BASES=(rcr rcrm1 rcrm2 rcrm3 rcrm4 rcrm5 rcrm6 rcrm7 rcrm8 rcrm9 rcrm10)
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
preparar() {   # $1 = base · $2 = la de cargos · $3 = la del reconocido
  fixture "$1"
  datos "$1"
  aplicar "$1" "$RENTAS"
  aplicar "$1" "$FINANZAS"
  aplicar "$1" "$2"
  aplicar "$1" "$3"
}

echo "── 1/5 · fixture (rentas_modulo: Storage mínimo + RBAC real + unidades) ──"
fixture rcr
echo "  OK    storage.objects con RLS, storage.foldername, user_has_permission vigente"

echo "── 2/5 · datos ─────────────────────────────────────────────────────────"
datos rcr
echo "  OK    padrón de rentas_modulo + cuenta de plataforma"

echo "── 3/5 · rentas_modulo y la migración, DOS veces ───────────────────────"
aplicar rcr "$RENTAS"
aplicar rcr "$FINANZAS"
aplicar rcr "$NUESTRA"
aplicar rcr "$SEGUNDA"
H1=$(huella rcr)
aplicar rcr "$NUESTRA"
aplicar rcr "$SEGUNDA"
H2=$(huella rcr)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d rcr -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
echo "$SALIDA" | sed -n 's/.*NOTICE:  /  /p'
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
echo "  OK    $TOTAL comprobaciones"

echo "── 5/5 · mutantes: sin cada compuerta, la suite debe fallar ────────────"
mutante() {   # $1 = base · $2 = etiqueta · $3 = patrón que se quita · $4 = reemplazo · $5 = migración (NUESTRA)
  local ORIG="${5:-$NUESTRA}"
  grep -qF -- "$3" "$ORIG" || { echo "❌ el mutante «$2» no encuentra su línea en la migración: $3"; exit 1; }
  python3 - "$ORIG" "$MUT" "$3" "$4" <<'PY'
import sys
src, dst, pat, rep = sys.argv[1:5]
s = open(src, encoding='utf-8').read()
assert s.count(pat) == 1, f'el patrón aparece {s.count(pat)} veces'
open(dst, 'w', encoding='utf-8').write(s.replace(pat, rep, 1))
PY
  if [ "$ORIG" = "$NUESTRA" ]; then preparar "$1" "$MUT" "$SEGUNDA"; else preparar "$1" "$NUESTRA" "$MUT"; fi
  if psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$AQUI/assert.sql" >/dev/null 2>&1; then
    echo "❌ el mutante «$2» pasó la suite: la regla no está probada"; exit 1
  fi
  echo "  OK    sin [$2] la suite falla"
}
mutante rcrm1 "la reserva es de la propiedad"        "                    WHERE r.id = NEW.reserva_id AND r.propiedad_id = NEW.propiedad_id) THEN"   "                    WHERE r.id = NEW.reserva_id) THEN"
mutante rcrm2 "exactamente una reserva"             "  CONSTRAINT rentas_cargos_reserva_una_reserva_check CHECK (num_nonnulls(reserva_id, reserva_str_id) = 1),"   ""
mutante rcrm3 "categoría según el tipo"             "    OR (tipo = 'reclamo' AND categoria IN ('danio', 'faltante', 'otro'))"   "    OR (tipo = 'reclamo')"
mutante rcrm4 "cobrado exige fecha y monto"         "    OR (estado = 'cobrado' AND cobrado_en IS NOT NULL AND monto_cobrado IS NOT NULL AND monto_cobrado > 0)"   "    OR (estado = 'cobrado')"
mutante rcrm5 "lo cobrado no se borra"              "  USING (estado <> 'cobrado'"   "  USING (true"
mutante rcrm6 "permiso de Reservas para crear"      "              AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.create'), false)));"   "              );"
mutante rcrm7 "reserva STR de la unidad"            "                         AND s.unidad_id = v_prop.unidad_id) THEN"   "                         ) THEN"
mutante rcrm8 "Finanzas edita (marca cobrado)"     "           OR ((SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))"   "           OR (false"
mutante rcrm9 "reconocido ≤ reclamado"              "    OR (monto_reconocido >= 0 AND monto_reconocido <= monto"   "    OR (monto_reconocido >= 0"   "$SEGUNDA"
mutante rcrm10 "justificación si se reconoce menos" "        AND (monto_reconocido = monto OR btrim(coalesce(justificacion, '')) <> ''))"   "        )"   "$SEGUNDA"

echo
echo "✅ rentas_cargos_reserva: adicionales y reclamos ligados a una reserva de la propiedad, reconocido con justificación, cobrado con fecha y monto, RLS de Reservas/Finanzas"
