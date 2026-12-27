# Salud360

Sistema clínico: API Node.js/Express, web Angular y PostgreSQL.

| Carpeta | Contenido |
| --- | --- |
| `backend/`, `frontend/` | API y aplicación web |
| `movil/`, `backend-movil/` | App móvil y su backend, sin modificar |
| `db/` | Esquema, auditoría y datos ficticios |
| `pruebas/`, `evidencias/`, `docs/` | Pruebas, resultados e informes |

## Instalar
Requiere Node 22 y PostgreSQL 16 o superior.

1. Crear una base de prueba y ejecutar en orden `db/01_esquema.sql`, `db/02_seguridad.sql` y `db/03_datos_prueba.sql`.
   En una base que ya existe, ejecutar **solo** `db/02_seguridad.sql`: sin él no se guarda la auditoría.
2. En `backend/`, copiar `.env.example` como `.env`, completarlo y ejecutar `npm ci` y `npm start`.
3. En `frontend/`, ejecutar `npm ci` y `npm start`. Abrir http://localhost:4200.

Los usuarios ficticios están en `db/03_datos_prueba.sql`.

## Probar
- `cd backend && npm test`: `DB_NAME` debe contener la palabra "prueba". Las pruebas modifican los datos.
- `pruebas/seguridad/ataques.sh http://localhost:3000/api`: diez ataques; vuelva a cargar la base después.
- `pruebas/carga/carga.js`: carga con k6.
- `pruebas/confiabilidad/experimento.py`: fallos controlados en un laboratorio Linux.
