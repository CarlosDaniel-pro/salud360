# Salud360

Sistema clínico: API Node.js/Express, web Angular y PostgreSQL.

| Carpeta | Contenido |
| --- | --- |
| `backend/` | API única para la web y la app móvil |
| `frontend/`, `movil/` | Aplicación web (Angular) y móvil (Ionic) |
| `db/` | Esquema, auditoría, datos ficticios y reglas de negocio |
| `pruebas/`, `evidencias/`, `docs/` | Pruebas, resultados e informes |

## Instalar
Requiere Node 22 y PostgreSQL 16 o superior.

1. Crear una base de prueba y ejecutar en orden `db/01_esquema.sql`, `db/02_seguridad.sql`, `db/03_datos_prueba.sql`, `db/04_reglas_negocio.sql`, `db/05_citas_motivo.sql`, `db/06_especialidad_unica.sql`, `db/07_verificacion_formal.sql` y `db/08_mfa_notificaciones.sql`.
   En una base que ya existe, ejecutar **solo** los scripts 02, 04, 05, 06, 07 y 08: sin ellos la API no funciona completa.
2. En `backend/`, copiar `.env.example` como `.env`, completarlo y ejecutar `npm ci` y `npm start`.
3. En `frontend/`, ejecutar `npm ci` y `npm start`. Abrir http://localhost:4200.

4. En `movil/`, ejecutar `npm ci` y `npm start` para verla en el navegador. En Android: `npm run android` y abrir la carpeta `movil/android` en Android Studio. El emulador se conecta a la API de la computadora con la dirección `10.0.2.2`.
   La versión de producción usa la dirección de `movil/src/environments/environment.prod.ts`.

Los usuarios ficticios están en `db/03_datos_prueba.sql`. La primera vez que un usuario cambia datos, el sistema le pide activar la verificación en dos pasos con una aplicación como Google Authenticator.

Para publicar la API: `docs/DESPLIEGUE.md`. Para aplicar los scripts pendientes en una base existente: `npm run migrar` en `backend/`.

## Probar
- `cd backend && npm test`: `DB_NAME` debe contener la palabra "prueba". Las pruebas modifican los datos.
- `pruebas/seguridad/ataques.sh http://localhost:3000/api`: diez ataques; vuelva a cargar la base después.
- `pruebas/carga/carga.js`: carga con k6.
- `pruebas/compatibilidad/compatibilidad.js`: recorrido de la web y la app en dos navegadores.
- `pruebas/confiabilidad/experimento.py`: fallos controlados en un laboratorio Linux.
