# Registro de cambios

## Sin publicar
Cambios previos a la línea base LB-1 (`v1.0.0`).

### Seguridad y confiabilidad (`celi/fases-1-2`)
- Sesión obligatoria, permisos por rol, límite de intentos y auditoría en la API web.
- La API web sigue activa si se corta la conexión con PostgreSQL.

### Base de datos (`jackeline/base-datos`)
- Nueva migración `db/04_reglas_negocio.sql` con las reglas de RF_04 a RF_11.
- El historial clínico se da de baja sin borrarse.

### Web (`jackeline/correcciones-web`)
- La agenda usa la fecha local y muestra las citas finalizadas y canceladas del médico.
- Editar un historial conserva sus datos y diagnósticos.

## v0.0-original
Código recibido de la web, la app móvil y sus dos API.
