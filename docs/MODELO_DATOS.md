# Modelo de datos

Corresponde a los scripts `db/01`, `02`, `04`, `05` y `06`. La web y la app móvil usan esta misma estructura.

```mermaid
erDiagram
  persona ||--o| usuario : "tiene cuenta"
  persona ||--o| paciente : "es"
  persona ||--o| medico : "es"
  usuario ||--o| medico : "accede como"
  usuario ||--o| recepcionista : "accede como"
  medico ||--o{ medico_especialidad : "atiende"
  especialidad ||--o{ medico_especialidad : "agrupa"
  medico ||--o{ horario_medico : "define"
  medico ||--o{ cita_medica : "recibe"
  paciente ||--o{ cita_medica : "solicita"
  especialidad |o--o{ cita_medica : "clasifica"
  paciente ||--o{ historial_medico : "acumula"
  medico ||--o{ historial_medico : "registra"
  especialidad |o--o{ historial_medico : "clasifica"
  cita_medica |o--o{ historial_medico : "origina"
  historial_medico ||--o{ historial_diagnostico : "incluye"
  diagnostico ||--o{ historial_diagnostico : "codifica CIE-10"
```

La tabla `auditoria` no tiene clave foránea a `usuario`, para que el registro sobreviva a los cambios de la cuenta.

El script `db/08` (RFC-01) agrega `mfa_usuario`, con el secreto cifrado del segundo factor de cada `usuario`, y `notificacion`, con los avisos de citas de cada `usuario`.

La tabla `migracion` solo anota los scripts que aplicó `backend/migrar.js`; no forma parte del modelo.

## Restricciones

| Tabla | Restricción |
| --- | --- |
| `persona` | Cédula única de 10 dígitos |
| `usuario` | Correo único; una cuenta por persona; contraseña guardada como hash |
| `medico` | Licencia única |
| `paciente` | Fecha de nacimiento no futura; sexo `M` o `F` |
| `horario_medico` | Día de 1 (lunes) a 7; inicio menor que fin |
| `cita_medica` | Inicio menor que fin; estado `Agendada`, `Finalizada` o `Cancelada` |
| `historial_medico` | Peso y estatura mayores que cero; el IMC lo calcula la base |

## Triggers

| Trigger | Regla | Requisito | Prueba |
| --- | --- | --- | --- |
| `trg_validar_cita` | Fecha no pasada, médico y paciente activos, especialidad y horario del médico, sin choques; una cita cerrada no cambia | RF_06, RF_09 | PB-01 a PB-05 |
| `trg_validar_hora_cita` | No agendar hoy en una hora que ya pasó | RF_06 | PB-16 |
| `trg_validar_cita_historial` | El historial solo se une a una cita del mismo médico y paciente | RF_02, RF_09 | PB-17 |
| `trg_bloquear_persona`, `trg_bloquear_horario` | La baja y el cambio de horario esperan a las reservas en curso | RF_05, RF_07, RF_08 | PB-18 |
| `trg_validar_baja_persona` | No dar de baja a un médico o paciente con citas pendientes | RF_05, RF_07 | PB-06 |
| `trg_validar_nombre_especialidad` | El nombre no se repite | RF_04 | PB-15 |
| `trg_validar_baja_especialidad` | No dar de baja una especialidad con médicos o citas | RF_04 | PB-07 |
| `trg_validar_cambio_horario` | No quitar un bloque con citas | RF_08 | PB-08 |
| `trg_historial_sin_borrado` | El historial no se borra; se usa `estado = false` | RF_10 | PB-09 |
| `trg_validar_signos_vitales` | Rangos de signos vitales | RF_11 | PB-10 |
| `trg_valida_cedula`, `trg_valida_fecha_nacimiento` | Datos personales válidos | RF_05, RF_07 | PS-11 (cédula) |
| `trg_asignar_rol_medico`, `trg_asignar_rol_recepcionista` | Asignan el rol a la cuenta | RF_02 | Sin prueba propia |
| `trg_auditoria_inmutable`, `trg_auditoria_no_truncate` | La auditoría no se altera | RF-10 del enunciado | PS-15 |

## Decisiones aprobadas con la ERS 2.0

Aprobadas por el grupo el 29 de diciembre de 2026:
- Los rangos de signos vitales de RF_11.
- «Pendiente» significa una cita `Agendada` con fecha de hoy en adelante.

Evidencia: `evidencias/base-datos/`.
