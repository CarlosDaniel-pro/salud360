# Prueba de usabilidad (RNF_07)

**Estado: pendiente.** Requiere personas. Este documento es la guía; no contiene resultados.

**Objetivo:** comprobar que un usuario capacitado completa sus tareas sin ayuda.

**Participantes:** cinco personas ajenas al desarrollo, al menos una por rol. Antes, explicar cada rol durante 10 minutos.

**Preparación:** base de prueba recién creada, usuarios de `db/03_datos_prueba.sql` y un teléfono con Google Authenticator. No usar datos reales.

| Tarea | Rol | Se cumple cuando | Tiempo máximo propuesto |
| --- | --- | --- | --- |
| U-1 Entrar y activar la verificación en dos pasos | Recepcionista | La primera operación se guarda | 4 min |
| U-2 Agendar una cita | Recepcionista | Aparece en la agenda | 2 min |
| U-3 Cancelar una cita en la app | Recepcionista | Sale el aviso «La cita se canceló» | 1 min |
| U-4 Registrar un historial y leer la alerta del IMC | Médico | El historial aparece en la lista | 5 min |
| U-5 Encontrar qué cita se canceló hoy | Médico | La identifica en los avisos | 1 min |
| U-6 Descargar el reporte del mes | Administrador | Abre el archivo CSV | 2 min |

**Durante la prueba:** leer la tarea y no ayudar. Anotar el tiempo, los errores y si la persona pidió ayuda.

| Participante | Tarea | ¿Completó sin ayuda? | Tiempo | Errores | Comentario |
| --- | --- | --- | --- | --- | --- |
| P1 | U-1 | | | | |

**Métrica:** tareas completadas sin ayuda ÷ tareas asignadas × 100. **Umbral propuesto:** 80 %.
