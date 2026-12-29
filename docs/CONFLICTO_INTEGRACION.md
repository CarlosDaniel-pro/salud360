# Integración controlada: conflicto entre ramas

**Responsable:** Jackeline Toapanta · **Fecha:** 29 de diciembre de 2026

| Dato | Valor |
| --- | --- |
| Rama de destino | `jackeline/integracion` (e0c4a43), que contiene `celi/fases-1-2` y `jackeline/base-datos` |
| Rama incorporada | `jackeline/correcciones-web` (9d231aa), creada desde `v0.0-original` |
| Comando | `git merge --no-ff jackeline/correcciones-web` |
| Archivos en conflicto | `backend/index.js` y `backend/.env.example` |
| Commit resultante | `953c15c` |

## Conflicto 1: `backend/index.js`
**Causa.** El archivo original usaba finales de línea de Windows (CRLF). El commit `6e089c9`, que agregó la seguridad, lo guardó con LF. La corrección web partió del original y conservó CRLF. Para Git todas las líneas eran distintas y marcó el archivo completo.

Al igualar los finales de línea quedó un solo choque de contenido, en la consulta de historiales:
- `jackeline/base-datos` agregó `WHERE h.estado = true`, para ocultar los dados de baja.
- `jackeline/correcciones-web` agregó `p.cedula` al `GROUP BY`, para poder editar sin perder datos.

**Solución.** Se unió el archivo con finales LF y se conservaron las dos partes:

```sql
WHERE h.estado = true
GROUP BY h.id_historial, p.cedula, p.nombres, p.apellidos, m.nombres, m.apellidos, e.nombre
```

## Conflicto 2: `backend/.env.example`
**Causa.** Las dos ramas crearon el mismo archivo por separado (conflicto *add/add*).

**Solución.** Se conservaron las variables de seguridad de Carlos y los valores de ejemplo de la otra rama. No contiene claves.

## Comprobación
- PB-11 y PB-12 prueban que los cambios de la rama web siguen funcionando.
- PS-01 a PS-15 y PR-01 prueban que la seguridad y la recuperación se conservaron.
- Resultado en `88fee2a`: 33 de 33 pruebas de la API y 7 de 7 de la web.
- `.gitattributes` evita que el conflicto por finales de línea se repita en la API.

**Evidencia:** `evidencias/integracion/conflicto_git.txt` y `evidencias/integracion/pruebas_integracion.txt`.

Para ver la unión: `git show 953c15c` o `git log --graph --oneline`.
