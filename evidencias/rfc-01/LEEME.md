# Evidencias del cambio de emergencia (RFC-01)

Versión evaluada: `7d2a3da`. «Antes» es `e12e846`.

| Archivo | Qué demuestra |
| --- | --- |
| `pruebas_automaticas.txt` | Regresión de la API, la web y la app |
| `ataques.csv` | Los diez ataques de Carlos, antes y después |
| `carga.jsonl` | Carga con 50, 100 y 200 usuarios, antes y después |
| `experimento_fallos.json` | Ocho fallos provocados en 540 s; «antes» es `e12e846` y «despues» es `7d2a3da` |
| `uso_estadistico.txt` | 1500 operaciones al azar contra las propiedades del modelo |
| `compatibilidad.csv` | Recorridos en Chrome y Edge, en escritorio y con tamaño de teléfono |
| `npm_audit.txt` | Librerías de producción sin fallas conocidas |
| `web_*.png`, `app_mfa.png` | Capturas de los recorridos, con datos ficticios |

- Las dos versiones se midieron en el mismo equipo. No se comparan con las cifras de otras carpetas.
- La carga solo hace consultas. No mide la verificación del código.
- El tamaño de teléfono se simuló en el navegador. Falta un teléfono Android real.
- El laboratorio no tiene acceso a los servidores externos de la web: Bootstrap se cargó desde copias locales y algunos íconos no aparecen.
