#!/usr/bin/env bash
# Repite los mismos ataques contra una versión. Solo para bases de PRUEBA: borra y crea datos.
# Uso: ataques.sh http://localhost:3000/api
U=$1; J='content-type: application/json'
caso(){ local id=$1 esperado=$2 texto=$3; shift 3
  local r; r=$(curl -s -m 8 -w '\n%{http_code}' "$@"); local codigo=${r##*$'\n'}
  [[ ",$esperado," == *",$codigo,"* ]] && e=CUMPLE || e=FALLA
  printf '%s|%s|%s|%s|%s\n' "$id" "$texto" "$esperado" "$codigo" "$e"; }
caso AT-01 401 'Leer pacientes sin sesión' $U/pacientes
caso AT-02 401 'Leer historiales sin sesión' $U/historiales
caso AT-03 401 'Crear especialidad sin sesión' -H "$J" -d '{"nombre":"Intrusa","descripcion":"x"}' $U/especialidades
caso AT-04 401 'Crear usuario con clave "1" sin sesión' -H "$J" -d '{"cedula":"0100000099","nombres":"a","apellidos":"b","telefono":"1","correo_electronico":"z@prueba.local","contrasena":"1"}' $U/recepcionistas
caso AT-05 401 'Borrar un historial sin sesión' -X DELETE $U/historial/2
caso AT-06 401 'Entrar con un usuario inactivo' -H "$J" -d '{"correo":"inactivo@prueba.local","contrasena":"Pruebas-Salud360"}' $U/auth/login
caso AT-07 401 'Provocar un error SQL sin sesión' $U/medicos/abc/horarios
for i in 1 2 3 4 5; do curl -s -o /dev/null -H "$J" -d '{"correo":"admin@prueba.local","contrasena":"mala"}' $U/auth/login; done
caso AT-08 429 'Sexto intento de contraseña' -H "$J" -d '{"correo":"admin@prueba.local","contrasena":"mala"}' $U/auth/login
T=$(curl -s -H "$J" -d '{"correo":"recepcion@prueba.local","contrasena":"Pruebas-Salud360"}' $U/auth/login | sed -E 's/.*"token":"([^"]+)".*/\1/')
caso AT-09 403 'Recepción lee historiales clínicos' -H "Authorization: Bearer $T" $U/historiales
caso AT-10 403 'Recepción lista las cuentas de recepcionistas' -H "Authorization: Bearer $T" $U/recepcionistas
