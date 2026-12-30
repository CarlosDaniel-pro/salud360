# Registro de cambios

## Sin publicar: candidata a LB-2 (`v1.1.0`)
RFC-01. Se une después de aprobar la LB-1. Detalle: `docs/cambios/RFC-01_MFA.md`.

- **Verificación en dos pasos (TOTP)** en toda operación que cambia datos, en la API, la web y la app. Las sesiones abiertas siguen sirviendo.
- **Reporte de indicadores** para el administrador, por período y con descarga en CSV.
- **Avisos de citas** agendadas, reprogramadas y canceladas para el médico y la recepción.
- **Web en teléfonos:** el menú pasa arriba; antes ocupaba dos tercios de la pantalla.
- Nueva migración `db/08_mfa_notificaciones.sql`. Solo agrega tablas.

## Sin publicar: candidata a LB-1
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

### Arquitectura (`jackeline/arquitectura`)
- La API se separa en seguridad, rutas, servicios y datos.
- Editar un paciente ya no borra su dirección.

### App móvil (`jackeline/movil-citas`)
- Usa la misma API que la web. Se elimina `backend-movil`.
- La recepcionista agenda, reprograma y cancela citas; se avisa de las citas de hoy.
- Mensajes para falta de conexión, espera y sesión vencida.
- Nueva migración `db/05_citas_motivo.sql`.

### Web (`jackeline/web-ajustes`)
- Solo se ofrecen horas libres. Alerta del IMC por color. Calendario por meses.
- El médico ve los historiales de sus pacientes; el panel no nombra pacientes.

### Base de datos (`jackeline/especialidad-unica`)
- `db/06_especialidad_unica.sql`: no se repite el nombre de una especialidad.

### Librerías (`jackeline/dependencias`)
- App móvil: Angular 20.3.36 y Capacitor 8.7.2, sin fallas reportadas en producción.

### Despliegue (`jackeline/despliegue`)
- `backend/migrar.js` aplica los scripts pendientes de la base. `render.yaml` publica la API.
- La API acepta `DATABASE_URL` y conexión cifrada con la base.

### Modelo formal y Cleanroom (`ybellise/modelo-formal`)
- Modelo en TLA+ de citas, historiales y permisos, verificado con TLC.
- `db/07_verificacion_formal.sql` corrige tres huecos que encontró el modelo.
- Pruebas PB-16 a PB-19 y prueba estadística de uso.

### Documentación (`jackeline/ers-2.0`)
- ERS 2.0 y documento de arquitectura.

## v0.0-original
Código recibido de la web, la app móvil y sus dos API.
