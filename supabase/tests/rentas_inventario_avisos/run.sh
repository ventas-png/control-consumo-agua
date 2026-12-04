#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231002700_rentas_inventario_avisos_correo.
#
# QUÉ HACE
#   1 · fixture   el de rentas_modulo (RBAC real, unidades, catálogo de permisos)
#   2 · datos     padrón + plataforma + lo que la migración da por dado de la
#                 plataforma (cola de correo, cuentas de Gmail, cron, permisos por id)
#   3 · migra     rentas (20261125), revisiones (001700) y la nuestra DOS veces
#   4 · invariantes  assert.sql, como cada persona:
#                   A  catálogo y permisos de las dos tablas y de la función
#                   O  activar y desactivar: cada quien lo suyo
#                   E  a quién le llega, por qué propiedades y con qué texto
#                   N  no se repite; vuelve a avisar cuando toca la siguiente
#                   C  sin cuenta de correo no se pierde el aviso
#                   X  quién deja de recibir (permiso, servicio, cuenta, empresa)
#   5 · mutantes  copias de la migración, cada una sin una compuerta: DEBE fallar
#
# USO:  supabase/tests/rentas_inventario_avisos/run.sh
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
REVIS="$MIGS/20261231001700_rentas_inventario_revisiones.sql"
NUESTRA="$MIGS/20261231002700_rentas_inventario_avisos_correo.sql"

if [ -n "${PGBIN:-}" ]; then PATH="$PGBIN:$PATH"; else
  for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
fi
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/riadata.XXXX)
SOCK=$(mktemp -d /tmp/riasock.XXXX)
MUT=$(mktemp /tmp/riamut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55613}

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
BASES=(ria riam1 riam2 riam3 riam4 riam5 riam6 riam7 riam8)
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
  aplicar "$1" "$REVIS"
  aplicar "$1" "$2"
}

echo "── 1/5 · fixture (rentas_modulo: RBAC real + unidades) ─────────────────"
fixture ria
echo "  OK    user_has_permission vigente, propiedades y proyectos"

echo "── 2/5 · datos ─────────────────────────────────────────────────────────"
datos ria
echo "  OK    padrón de rentas_modulo + plataforma + cola de correo, cuentas de Gmail y cron de prueba"

echo "── 3/5 · rentas_modulo, revisiones (001700) y la migración, DOS veces ──"
aplicar ria "$RENTAS"
aplicar ria "$REVIS"
aplicar ria "$NUESTRA"
H1=$(huella ria)
aplicar ria "$NUESTRA"
H2=$(huella ria)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo ($H1 ≠ $H2)"; exit 1; }
echo "  OK    idempotente: la huella del catálogo no cambia al re-aplicar"

echo "── 4/5 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d ria -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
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
mutante riam1 "permiso de editar el inventario"   "AND public.usuario_tiene_permiso(a.user_id, 'rentas.inventario.edit')"                      ""
mutante riam2 "acceso al proyecto de la propiedad" "AND (p.project_id IS NULL OR public.usuario_acceso_a_proyecto(r.user_id, p.project_id))"   ""
mutante riam3 "sin cuenta de correo no se registra" "CONTINUE WHEN NOT r.gmail_propio AND NOT v_plataforma;"                                   ""
mutante riam4 "zona horaria de la empresa"         "v_hoy := (p_ahora AT TIME ZONE r.timezone)::date;"                                         "v_hoy := (p_ahora AT TIME ZONE 'UTC')::date;"
mutante riam5 "cada quien activa lo suyo"          "WITH CHECK (user_id = (SELECT auth.uid())"                                                 "WITH CHECK (true"
mutante riam6 "sólo cuentas activas"               "WHERE au.activo"                                                                           "WHERE true"
mutante riam7 "servicio de Rentas contratado"      "AND COALESCE(c.servicio_rentas, false)"                                                    ""
mutante riam8 "función cerrada a clientes"         "REVOKE ALL ON FUNCTION public.enqueue_avisos_revision_inventario(timestamptz) FROM PUBLIC, anon, authenticated;" ""

echo
echo "✅ rentas_inventario_avisos: el aviso por correo lo activa cada persona, le llega sólo por lo que puede revisar, una vez por fecha, y no se pierde si aún no hay cuenta de correo"
