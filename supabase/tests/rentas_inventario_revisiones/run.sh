#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231001700_rentas_inventario_revisiones.
#
# QUÉ HACE
#   1 · fixture   el de rentas_modulo (RBAC real, unidades, catálogo de permisos)
#   2 · datos     padrón de rentas_modulo + cuenta de plataforma + zona horaria
#   3 · migra     20261125000000 (rentas) y la nuestra DOS veces → idempotente
#   4 · invariantes  assert.sql, como cada persona:
#                   A  catálogo: columnas, tablas de sólo lectura, ACL de la función
#                   R  registrar: actualiza el inventario y deja el historial
#                   P  quién puede registrar (empresa, proyecto, permiso, servicio)
#                   V  validaciones: artículo ajeno, repetido, estado inválido
#                   L  quién lee el historial; nadie lo escribe por la API
#                   H  el acta sobrevive a que el artículo se elimine
#                   D  periodicidad de revisión por propiedad
#   5 · mutantes  copias de la migración, cada una sin una compuerta: DEBE fallar
#
# USO:  supabase/tests/rentas_inventario_revisiones/run.sh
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
NUESTRA="$MIGS/20261231001700_rentas_inventario_revisiones.sql"

if [ -n "${PGBIN:-}" ]; then PATH="$PGBIN:$PATH"; else
  for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
fi
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/rirdata.XXXX)
SOCK=$(mktemp -d /tmp/rirsock.XXXX)
MUT=$(mktemp /tmp/rirmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55612}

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
BASES=(rir rirm1 rirm2 rirm3 rirm4 rirm5 rirm6 rirm7)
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
\i datos.sql
SQL
}
preparar() {   # $1 = base · $2 = archivo de migración
  fixture "$1"
  datos "$1"
  aplicar "$1" "$RENTAS"
  aplicar "$1" "$2"
}

echo "── 1/5 · fixture (rentas_modulo: RBAC real + unidades) ─────────────────"
fixture rir
echo "  OK    user_has_permission vigente, propiedades y proyectos"

echo "── 2/5 · datos ─────────────────────────────────────────────────────────"
datos rir
echo "  OK    padrón de rentas_modulo + cuenta de plataforma + zona horaria de la empresa"

echo "── 3/5 · rentas_modulo y la migración, DOS veces ───────────────────────"
aplicar rir "$RENTAS"
aplicar rir "$NUESTRA"
H1=$(huella rir)
aplicar rir "$NUESTRA"
H2=$(huella rir)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d rir -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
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
mutante rirm1 "servicio de Rentas activo"          "OR NOT COALESCE(public.rentas_servicio_activo(), false)"                          ""
mutante rirm2 "propiedad accesible"                "OR NOT COALESCE(public.rentas_propiedad_accesible(p_propiedad), false)"           ""
mutante rirm3 "permiso de editar el inventario"    "OR NOT COALESCE(public.user_has_permission('rentas.inventario.edit'), false) THEN" "THEN"
mutante rirm4 "artículos de ESTA propiedad"        "WHERE i.propiedad_id = p_propiedad AND i.company_id = v_company"                  "WHERE true"
mutante rirm5 "historial de sólo lectura"          "GRANT SELECT ON public.rentas_inventario_revisiones, public.rentas_inventario_revision_items TO authenticated;" "GRANT ALL ON public.rentas_inventario_revisiones, public.rentas_inventario_revision_items TO authenticated;"
mutante rirm6 "el inventario se actualiza"         "         fecha_revision     = v_fecha"                                             "         fecha_revision     = i.fecha_revision"
mutante rirm7 "función cerrada a anon"             "REVOKE ALL ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) FROM PUBLIC, anon;" ""

echo
echo "✅ rentas_inventario_revisiones: la revisión actualiza el inventario y deja un historial que sólo escribe la función, con las mismas compuertas que editar un artículo"
