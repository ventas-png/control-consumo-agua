#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231001900_portal_accesos_por_miembro_y_str.
#
# QUÉ HACE
#   1 · fixture   padrón + RBAC + STR + Rentas (como rentas_contratos_admin) y lo del
#                 portal de residentes (fixture_portal.sql: clientes, unidad_residentes…)
#   2 · migra     el portal de propietario/inquilino (20260822000000, 20260825000000) y
#                 Rentas hasta los contratos de administración (20261125 … 20261231001800)
#   3 · datos     datos.sql: propietaria, familia, inquilino, la propiedad STR y noviembre
#   4 · la nuestra DOS veces → idempotente
#   5 · invariantes  assert.sql (A–F), como cada persona
#   6 · mutantes  copias de la migración, cada una sin una compuerta: la suite DEBE fallar
#
# USO:  supabase/tests/portal_accesos_str/run.sh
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
NUESTRA="$MIGS/20261231001900_portal_accesos_por_miembro_y_str.sql"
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

for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/pasdata.XXXX)
SOCK=$(mktemp -d /tmp/passock.XXXX)
MUT=$(mktemp /tmp/pasmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55471}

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
BASES=(pas pasm1 pasm2 pasm3 pasm4 pasm5 pasm6 pasm7 pasm8 pasm9 pasm10)
for db in "${BASES[@]}"; do psql -q -d postgres -c "CREATE DATABASE $db" >/dev/null; done

aplicar() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }
huella() { psql -q -At -d "$1" -f "$AQUI/huella.sql"; }
cd "$AQUI"

base() {   # fixture + padrón + portal y Rentas previos + datos de esta suite
  aplicar "$1" "$EVID/fixture.sql"
  aplicar "$1" "$RESP/fixture_rbac.sql"
  aplicar "$1" "$STRI/fixture_str.sql"
  aplicar "$1" "$RENT/fixture_rentas.sql"
  aplicar "$1" "$AQUI/fixture_portal.sql"
  psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i ../housekeeping_responsable/datos.sql
\i ../str_importacion/datos.sql
\i ../rentas_modulo/datos.sql
SQL
  for m in "${PREVIAS[@]}"; do aplicar "$1" "$MIGS/$m"; done
  PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" <<'SQL' >/dev/null
\i ../housekeeping_evidencias/lib.sql
\i datos.sql
SQL
}
preparar() {   # $1 = base · $2 = archivo de migración
  base "$1"
  aplicar "$1" "$2"
}

echo "── 1/5 · fixture + padrón + portal de propietario/inquilino + Rentas ──"
echo "── 2/5 · datos: propietaria, familia, inquilino, propiedad STR y noviembre ──"
base pas
echo "  OK    ${#PREVIAS[@]} migraciones previas aplicadas, datos cargados"

echo "── 3/5 · la migración, DOS veces ───────────────────────────────────────"
aplicar pas "$NUESTRA"
H1=$(huella pas)
aplicar pas "$NUESTRA"
H2=$(huella pas)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d pas -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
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
mutante pasm1  "al inquilino nunca str"            "IF 'str' = ANY (COALESCE(v_accesos, '{}'::text[])) THEN"                                    "IF false THEN"
mutante pasm2  "familia del inquilino ⊆ inquilino" "ELSIF NOT (v_accesos <@ COALESCE(v_inquilino.accesos, public.portal_accesos_operativos())) THEN" "ELSIF false THEN"
mutante pasm3  "recorte en cascada al núcleo"      "AND NOT (COALESCE(f.accesos, public.portal_accesos_operativos()) <@ v_accesos);"            "AND false;"
mutante pasm4  "tope del familiar del inquilino"   "IF FOUND AND NOT (v_accesos <@ v_tope) THEN"                                                "IF false THEN"
mutante pasm5  "estado STR sólo con str"           "AND 'str' = ANY (COALESCE(ur.accesos, '{}'::text[])))"                                     ")"
mutante pasm6  "portal: str sólo a quien se le dio" "OR (r.rol = 'familiar' AND 'str' = ANY (COALESCE(r.accesos, '{}'::text[]))))"             "OR r.rol = 'familiar')"
mutante pasm7  "sin contacto del huésped"          "'huesped_nombre', r.huesped_nombre,"                                                        "'huesped_nombre', r.huesped_nombre, 'huesped_email', r.huesped_email,"
mutante pasm8  "sólo gastos del propietario"       "AND g.a_cargo_de = 'propietario'"                                                           ""
mutante pasm9  "Rentas apagado no cuenta"          "AND c.servicio_rentas IS TRUE"                                                              ""
mutante pasm10 "cambiar el tipo suelta la selección" "NEW.accesos := NULL;"                                                                     "NULL;"
echo
echo "✅ portal_accesos_str: el propietario decide qué ve cada familiar y su inquilino, el inquilino nunca ve el dinero del propietario, y el estado STR llega sólo a quien corresponde y sin datos del huésped"
