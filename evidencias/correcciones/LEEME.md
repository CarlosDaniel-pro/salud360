# Evidencias de la versión corregida

| Archivo | Qué demuestra | Versión evaluada |
| --- | --- | --- |
| `pruebas_automaticas.txt` | Pruebas de la API, la web y la app | 4fb9abe |
| `migraciones.txt` | Los scripts pendientes se aplican una sola vez y conservan los datos | 4fb9abe |
| `render_publicado.png` | La API publicada aplicó los seis scripts | 974a8f0 |
| `pull_request_1.png` | Pull request de `jackeline/integracion` hacia `main`, abierto | fddebe5 |
| `ataques.csv` | Los diez ataques de Carlos se siguen rechazando | 79c01f2 |
| `carga.jsonl` | Carga con 50, 100 y 200 usuarios | b546239 y 79c01f2 |
| `experimento_fallos.json` | Ocho fallos provocados en 540 s | «antes» es b546239 y «despues» es 79c01f2 |
| `web_*.png`, `movil_*.png` | Recorrido real en Chrome contra la API, con datos ficticios | Código de 7a2bed6 |

- Las dos versiones se midieron en el mismo equipo. No se comparan con las cifras de `evidencias/fase2`, tomadas en otro.
- La carga usó `pruebas/carga/carga_node.js`, porque k6 no estaba disponible.
- Después de 79c01f2 se agregaron el script 06 de la base, actualizaciones de librerías, el programa de migraciones y documentos. La carga y los fallos no se repitieron.
- La app se probó en el navegador con tamaño de teléfono. Falta probarla en un emulador o teléfono Android.
