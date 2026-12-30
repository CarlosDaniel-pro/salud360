# Modelo formal de citas e historiales (CI-06)

Responsable: Ybellise Ullauri. Está escrito en TLA+ y se verifica con TLC 2.19.

| Archivo | Contenido |
| --- | --- |
| `Salud360.tla` | Citas, historiales y permisos (RF_02, RF_06, RF_07, RF_09, RF_10) |
| `Concurrencia.tla` | Dos reservas y una baja al mismo tiempo |
| `corregida.cfg`, `concurrencia_corregida.cfg` | Sistema corregido: no debe haber errores |
| `ce0` a `ce4` | Quitan una regla cada uno: deben dar un contraejemplo |

## Verificar
Requiere Java y `tla2tools.jar` (https://github.com/tlaplus/tlaplus/releases).

    bash modelo/verificar.sh /ruta/tla2tools.jar

## Qué encontró
| Caso | Hueco en la versión 40c7c05 | Corrección | Prueba |
| --- | --- | --- | --- |
| CE-1 | Se podía agendar hoy en una hora que ya pasó | `trg_validar_hora_cita` | PB-16 |
| CE-2 | Un médico cerraba la cita de otro al guardar un historial | `trg_validar_cita_historial` | PB-17 |
| CE-3 | Se daba de baja a un médico mientras se le agendaba una cita | `trg_bloquear_persona`, `trg_bloquear_horario` | PB-18 |

CE-0 reproduce la doble reserva del código original y CE-4, el requisito contradictorio (RFC-02).

## Límites
- El modelo usa 2 médicos, 2 pacientes, 2 citas, 1 historial y 2 horas. TLC revisa todos los casos de ese tamaño, no de cualquier tamaño.
- El modelo se escribió a partir del código; que coincidan se comprueba con pruebas, no con una demostración.
- No incluye pacientes inactivos, horarios por día, signos vitales ni inicio de sesión.
- La prueba de uso (`pruebas/cleanroom/`) emplea un perfil supuesto. En ella toda baja de médico se rechazó, porque siempre había citas pendientes.
