#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231002601_portal_str_estado_cargos.
#
# QUÉ HACE
#   1 · base      la de portal_accesos_str (padrón, RBAC, STR, Rentas, portal y sus
#                 datos), con 20261231001900, los cargos (002400) y lo reconocido (002500)
#   2 · datos     datos.sql: cargos de Apto 1A (de noviembre, de otros meses,
#                 pendientes) y uno de otra propiedad
#   3 · la nuestra DOS veces → idempotente
#   4 · invariantes  assert.sql (G, H), como cada persona
#   5 · mutantes  copias de la migración, cada una sin un filtro: la suite DEBE fallar
#
# USO:  supabase/tests/portal_str_cargos/run.sh
# Requiere initdb/pg_ctl/psql. No toca ningún proyecto remoto: cluster temporal.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
PORT="$RAIZ/supabase/tests/portal_accesos_str"
RENT="$RAIZ/supabase/tests/rentas_modulo"
EVID="$RAIZ/supabase/tests/housekeeping_evidencias"
RESP="$RAIZ/supabase/tests/housekeeping_responsable"
STRI="$RAIZ/supabase/tests/str_importacion"
MIGS="$RAIZ/supabase/migrations"
NUESTRA="$MIGS/20261231002601_portal_str_estado_cargos.sql"
PREVIAS=(
  20260822000000_portal_inquilino_selfservice.sql
  20260825000000_portal_familiares_selfservice.sql
  20261125000000_rentas_modulo.sql
  20261128000000_rentas_finanzas.sql
  20261129000000_rentas_moneda.sql
  20261202000000_rentas_inventario_fotos.sql
  20261203000000_rentas_reservas_estancia.sql
  20261211000000_reservas_huesped_pais.sql
  20261231001100_rentas_cancelacion.sql
  20261231001800_rentas_contratos_administracion.sql
)
DESPUES=(
  20261231001900_portal_accesos_por_miembro_y_str.sql
  20261231002400_rentas_cargos_reserva.sql
  20261231002500_rentas_cargos_reconocido.sql
)

for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/pscdata.XXXX)
SOCK=$(mktemp -d /tmp/pscsock.XXXX)
MUT=$(mktemp /tmp/pscmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55472}

COMO=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  COMO="su postgres -c"
  chmod 755 "$AQUI" "$PORT" "$RENT" "$EVID" "$RESP" "$STRI" 2>/dev/null || true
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
BASES=(psc pscm1 pscm2 pscm3 pscm4 pscm5)
for db in "${BASES[@]}"; do psql -q -d postgres -c "CREATE DATABASE $db" >/dev/null; done

aplicar() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }
huella() { psql -q -At -d "$1" -f "$AQUI/huella.sql"; }
cd "$AQUI"

base() {   # lo de portal_accesos_str + 001900 + cargos + datos de esta suite
  aplicar "$1" "$EVID/fixture.sql"
  aplicar "$1" "$RESP/fixture_rbac.sql"
  aplicar "$1" "$STRI/fixture_str.sql"
  aplicar "$1" "$RENT/fixture_rentas.sql"
  aplicar "$1" "$PORT/fixture_portal.sql"
  psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i ../housekeeping_responsable/datos.sql
\i ../str_importacion/datos.sql
\i ../rentas_modulo/datos.sql
SQL
  for m in "${PREVIAS[@]}"; do aplicar "$1" "$MIGS/$m"; done
  PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i ../portal_accesos_str/datos.sql
SQL
  for m in "${DESPUES[@]}"; do aplicar "$1" "$MIGS/$m"; done
  PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i datos.sql
SQL
}
preparar() {   # $1 = base · $2 = archivo de migración
  base "$1"
  aplicar "$1" "$2"
}

echo "── 1/5 · base de portal_accesos_str + 001900 + cargos de reserva ───────"
echo "── 2/5 · datos: cargos de noviembre, de otros meses, pendientes y ajenos ─"
base psc
echo "  OK    ${#PREVIAS[@]} + ${#DESPUES[@]} migraciones previas aplicadas, datos cargados"

echo "── 3/5 · la migración, DOS veces ───────────────────────────────────────"
aplicar psc "$NUESTRA"
H1=$(huella psc)
aplicar psc "$NUESTRA"
H2=$(huella psc)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d psc -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
echo "$SALIDA" | sed -n 's/.*NOTICE:  /  /p'
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
echo "  OK    $TOTAL comprobaciones"

echo "── 5/5 · mutantes: sin cada filtro, la suite debe fallar ───────────────"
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
mutante pscm1 "desde el primer día del mes"     "AND cg.cobrado_en >= v_desde"                         ""
mutante pscm2 "hasta el último día del mes"     "AND cg.cobrado_en < v_hasta;"                         ";"
mutante pscm3 "sólo de la propiedad de la unidad" "WHERE cg.propiedad_id = v_prop.id"                   "WHERE true"
mutante pscm4 "sin notas internas"              "'comisionable', cg.comisionable,"                     "'comisionable', cg.comisionable, 'notas', cg.notas,"
mutante pscm5 "la reserva de Manejo de Rentas"  "WHERE rr.id = cg.reserva_id AND rr.propiedad_id = v_prop.id))" "WHERE false))"
echo
echo "✅ portal_str_cargos: el estado mensual del portal trae los adicionales y reclamos cobrados en el mes, con lo reconocido y su reserva, sin datos internos y sólo para quien ya lo veía"
