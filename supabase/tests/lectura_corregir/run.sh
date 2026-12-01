#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
# Verificación EJECUTABLE de 20261231000500_agua_lectura_corregir.
#
# QUÉ HACE
#   1 · base       fixture de registrar_lectura + delta de proteger_update_registros
#                  (policy real de UPDATE, security_logs, pagos, payment_requests)
#                  + el motor de lectura y de cobro (seis migraciones) + fixture-extra
#                  (cuentas con y sin el permiso; lecturas capturadas por el camino real)
#   2 · migra      aplica la migración DOS veces → idempotente
#   3 · invariantes  assert.sql (A–G), COMO `authenticated`
#   4 · mutantes   copias de la migración, cada una sin una regla: la suite DEBE fallar
#
# USO:  supabase/tests/lectura_corregir/run.sh
# Requiere initdb/pg_ctl/psql. No toca ningún proyecto remoto: cluster temporal.
# ════════════════════════════════════════════════════════════════════════════
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../.." && pwd)"
MIG_DIR="$RAIZ/supabase/migrations"
LECT="$RAIZ/supabase/tests/registrar_lectura"
UPD="$RAIZ/supabase/tests/proteger_update_registros"
MOTOR=(
  "$MIG_DIR/20260910000200_registrar_lectura_autoritativa.sql"
  "$MIG_DIR/20261231001000_registros_corte_exime_postgres.sql"
  "$MIG_DIR/20260910000300_reporte_inconsistencias_lecturas.sql"
  "$MIG_DIR/20260910235732_proteger_update_registros_y_cobro_autoritativo.sql"
  "$MIG_DIR/20260911031701_cerrar_exencion_definer_y_serializar_cobro.sql"
  "$MIG_DIR/20260911042839_conciliar_pago_externo_transaccional.sql"
  "$MIG_DIR/20260911181200_revocar_execute_agua_cobro_auditar.sql"
)
NUESTRA="$MIG_DIR/20261231000500_agua_lectura_corregir.sql"

for d in /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done
export PATH
command -v initdb >/dev/null || { echo "❌ falta initdb (instalá PostgreSQL)"; exit 1; }

DATA=$(mktemp -d /tmp/lcdata.XXXX)
SOCK=$(mktemp -d /tmp/lcsock.XXXX)
MUT=$(mktemp /tmp/lcmut.XXXX.sql)
PUERTO=${PGPORT_TEST:-55601}

COMO=""
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  COMO="su postgres -c"
  chmod 755 "$AQUI" "$LECT" "$UPD" 2>/dev/null || true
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
N_MUT=15
psql -q -d postgres -c "CREATE DATABASE lc" >/dev/null
for i in $(seq 1 $N_MUT); do psql -q -d postgres -c "CREATE DATABASE lcm$i" >/dev/null; done

aplicar() { PGOPTIONS="-c client_min_messages=warning" psql -q -v ON_ERROR_STOP=1 -d "$1" -f "$2" >/dev/null; }
detalle() { psql -q -At -d "$1" -c "
  SELECT x FROM (
    SELECT 'fn|' || md5(pg_get_functiondef(p.oid)) || '|' || coalesce(p.proacl::text, '')
      FROM pg_proc p WHERE p.oid = 'public.agua_lectura_corregir(uuid,numeric,text)'::regprocedure
    UNION ALL
    SELECT 'pol|' || policyname || '|' || cmd || '|' || coalesce(qual, '') FROM pg_policies WHERE tablename = 'agua_lecturas_correcciones'
    UNION ALL
    SELECT 'col|' || column_name || '|' || data_type || '|' || is_nullable FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'agua_lecturas_correcciones'
    UNION ALL
    SELECT 'acl|' || coalesce(relacl::text, '') || '|' || relrowsecurity FROM pg_class WHERE oid = 'public.agua_lecturas_correcciones'::regclass
    UNION ALL
    SELECT 'perm|' || key || '|' || category || '|' || label FROM public.permissions WHERE key = 'agua.tabla.correct'
    UNION ALL
    SELECT 'idx|' || indexdef FROM pg_indexes WHERE tablename = 'agua_lecturas_correcciones'
  ) t(x) ORDER BY x"; }
huella() { detalle "$1" | md5sum | cut -d" " -f1; }
cd "$AQUI"

base() {
  psql -q -d "$1" -c "CREATE EXTENSION IF NOT EXISTS dblink SCHEMA public" >/dev/null
  aplicar "$1" "$LECT/fixture.sql"
  aplicar "$1" "$UPD/fixture-extra.sql"
  psql -q -d "$1" -c "
    GRANT USAGE ON SCHEMA public, auth TO authenticated, anon, service_role;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.registros TO authenticated, service_role;
    GRANT SELECT, INSERT, UPDATE ON public.payment_requests, public.pagos,
                                    public.cuotas_condominio TO authenticated, service_role;
    GRANT SELECT ON public.contadores, public.tarifas, public.unidades, public.clientes,
                    public.projects, public.companies, public.app_users,
                    public.user_project_assignments, public.test_permisos,
                    public.reglas_mora_config TO authenticated, service_role;
  " >/dev/null
  for m in "${MOTOR[@]}"; do aplicar "$1" "$m"; done
  aplicar "$1" "$AQUI/fixture-extra.sql"
}

echo "── 1/4 · fixture: padrón de agua, motor de lectura y de cobro, cuentas y lecturas ─"
base lc
echo "  OK    5 lecturas capturadas por registrar_lectura · 2 supervisoras con el permiso"

echo "── 2/4 · la migración, DOS veces ───────────────────────────────────────"
aplicar lc "$NUESTRA"
D1=$(detalle lc); H1=$(huella lc)
aplicar lc "$NUESTRA"
D2=$(detalle lc); H2=$(huella lc)
[ "$H1" = "$H2" ] || { echo "❌ re-aplicar la migración cambió el catálogo"; diff <(echo "$D1") <(echo "$D2") | head; exit 1; }
echo "  OK    idempotente: función, tabla, policy, permiso y ACL no cambian al re-aplicar"

echo "── 3/4 · invariantes ───────────────────────────────────────────────────"
CODIGO=0
SALIDA=$(psql -q -v ON_ERROR_STOP=1 -d lc -f "$AQUI/assert.sql" 2>&1) || CODIGO=$?
echo "$SALIDA" | sed -n 's/.*NOTICE:  /  /p'
if [ "$CODIGO" -ne 0 ]; then
  echo; echo "❌ una invariante no se cumple:"
  echo "$SALIDA" | grep -E "ERROR|DETAIL|CONTEXT|LINE" | head -12
  exit 1
fi
TOTAL=$(echo "$SALIDA" | grep -c "NOTICE:  OK")
echo "  OK    $TOTAL comprobaciones"

echo "── 4/4 · mutantes: sin cada regla, la suite debe fallar ────────────────"
M=0
mutante() {   # $1 = etiqueta · $2 = patrón que se quita · $3 = reemplazo
  M=$((M + 1))
  python3 - "$NUESTRA" "$MUT" "$2" "$3" <<'PY2' || { echo "❌ el mutante «$1» no encuentra su línea (o no es única): $2"; exit 1; }
import sys
src, dst, pat, rep = sys.argv[1:5]
s = open(src, encoding='utf-8').read()
if s.count(pat) != 1: sys.exit(1)
open(dst, 'w', encoding='utf-8').write(s.replace(pat, rep))
PY2
  chmod 644 "$MUT"
  base "lcm$M"; aplicar "lcm$M" "$MUT"
  if psql -q -v ON_ERROR_STOP=1 -d "lcm$M" -f "$AQUI/assert.sql" >/dev/null 2>&1; then
    echo "❌ el mutante «$1» pasó la suite: la regla no está probada"; exit 1
  fi
  echo "  OK    sin [$1] la suite falla"
}
mutante "exige el permiso de corregir"          "        AND public.user_has_permission('agua.tabla.correct')
" ""
mutante "sólo su empresa"                       "        AND v_company = public.get_my_company_id()
" ""
mutante "alcance por proyecto"                  "        AND public.can_access_project(v_reg.project_id)
" ""
mutante "motivo obligatorio"                    "  IF length(v_motivo) < 10 THEN" "  IF false THEN"
mutante "no corrige lo que no está pendiente"   "  IF v_reg.estado IS DISTINCT FROM 'pendiente'
     OR " "  IF "
mutante "no corrige lo ya facturado"            "     OR COALESCE(v_reg.factura_estado, 'pendiente') <> 'pendiente'
" ""
mutante "no corrige con un cobro en curso"      "                 WHERE pr.registro_id = v_reg.id AND pr.estado <> 'failed') THEN" "                 WHERE pr.registro_id = v_reg.id AND false) THEN"
mutante "no baja de su lectura anterior"        "    IF p_lectura_correcta < COALESCE(v_reg.lectura_anterior, 0) THEN" "    IF false THEN"
mutante "tarifa vigente"                        "  IF v_tarifa.activa IS NOT TRUE THEN" "  IF false THEN"
mutante "no pisa una siguiente ya facturada"    "       OR COALESCE(v_sig.factura_estado, 'pendiente') <> 'pendiente'
" ""
mutante "no supera a la lectura siguiente"      "      IF v_sig.lectura_actual < p_lectura_correcta THEN" "      IF false THEN"
mutante "la siguiente toma el valor corregido"  "       SET lectura_anterior       = p_lectura_correcta," "       SET lectura_anterior       = r.lectura_anterior,"
mutante "la llave se apaga al terminar"         "  PERFORM set_config('agua.lectura_correccion_autorizada', 'off', true);" ""
mutante "deja rastro en security_logs"          "  VALUES (v_uid, 'agua_lectura.corregir', jsonb_build_object(" "  VALUES (v_uid, 'otra.cosa', jsonb_build_object("
mutante "el registro se lee sólo en su empresa" "      agua_lecturas_correcciones.company_id = (SELECT public.get_my_company_id())
      AND agua_lecturas_correcciones.project_id IN (" "      agua_lecturas_correcciones.project_id IN ("
[ "$M" -eq "$N_MUT" ] || { echo "❌ se esperaban $N_MUT mutantes y corrieron $M"; exit 1; }

echo
echo "✅ lectura_corregir: sólo quien tiene el permiso corrige una lectura pendiente, con motivo, recalculando con el motor de la captura y dejando registro"
