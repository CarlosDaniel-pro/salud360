#!/bin/bash
# Uso: bash verificar.sh /ruta/tla2tools.jar   (requiere Java)
# Descarga: https://github.com/tlaplus/tlaplus/releases (tla2tools.jar)
cd "$(dirname "$0")"; S=../evidencias/modelo/tlc; mkdir -p $S; T=$(mktemp -d)
for c in corregida ce1_hora_pasada ce2_cita_ajena ce4_borrado concurrencia_corregida ce3_baja_simultanea ce0_version_inicial; do
  case $c in concurrencia*|ce3*|ce0*) m=Concurrencia;; *) m=Salud360;; esac
  java -XX:+UseParallelGC -cp "$1" tlc2.TLC -workers 1 -metadir "$T/$c" -config $c.cfg $m.tla 2>&1 | grep -vE "^(Picked up|Parsing file|Semantic processing)" > $S/$c.txt
  printf '%-24s %s | %s\n' $c "$(grep -m1 -E 'No error|is violated|Error:' $S/$c.txt)" "$(grep -E 'distinct states found' $S/$c.txt | tail -1)"
done
