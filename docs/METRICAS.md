# Métricas del producto

**Responsable:** Jorge Jaramillo. Los resultados y su evidencia están en `evidencias/rfc-01/LEEME.md`.

| Métrica | Fórmula | Unidad | Fuente | Umbral | Interpretación |
| --- | --- | --- | --- | --- | --- |
| P95 de respuesta | Tiempo bajo el cual está el 95 % de solicitudes | ms | `carga.jsonl` | Menor a 10 000 | Si lo supera, no se libera |
| Solicitudes con error | Con error ÷ enviadas × 100 | % | `carga.jsonl` | 0 | Un error bajo carga exige revisar el servidor |
| Ataques rechazados | Rechazados ÷ ejecutados × 100 | % | `ataques.csv` | 100 | Un ataque exitoso bloquea la entrega |
| Pruebas aprobadas | Aprobadas ÷ ejecutadas × 100 | % | `pruebas_automaticas.txt` | 100 | Un fallo exige corrección |
| Disponibilidad en laboratorio | MTTF ÷ MTBF × 100 | % | `experimento_fallos.json` | 95 mensual | Compara versiones. No demuestra la meta mensual |
| MTTR | Tiempo caído ÷ fallos visibles | s | `experimento_fallos.json` | No mayor al de la versión anterior | Si sube, el cambio empeoró la recuperación |
| Operaciones críticas con MFA | Rutas que exigen el código ÷ rutas que cambian datos de la clínica × 100 | % | Prueba MFA-02 | 100 | Una ruta sin código incumple la RFC-01 |
| Compatibilidad web | Recorridos correctos ÷ ejecutados × 100 | % | `compatibilidad.csv` | 100 | Un fallo exige corregir ese navegador o tamaño |
| Vulnerabilidades en producción | Total que reporta `npm audit --omit=dev` | Cantidad | `npm_audit.txt` | 0 | Una alta o crítica bloquea la entrega |
| Requisitos con evidencia | Requisitos funcionales con prueba y evidencia ÷ total × 100 | % | Matriz de trazabilidad | 100 | Sin evidencia, el requisito no está demostrado |
| Tareas completadas sin ayuda | Completadas ÷ asignadas × 100 | % | `docs/PRUEBA_USABILIDAD.md` | 80 (propuesto) | Pendiente: requiere usuarios |
| Calidad del código | Cobertura, duplicación, complejidad, errores y vulnerabilidades | Según SonarQube | Panel de SonarQube | Por definir | Pendiente: análisis de SonarQube |
