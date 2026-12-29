# Publicar la API

`render.yaml` crea la API y una base PostgreSQL en Render. Al arrancar, `backend/migrar.js` ejecuta los scripts de `db/` que falten, así que no hay que correrlos a mano.

## Servicio nuevo
1. En Render: **New > Blueprint** y elegir este repositorio y su rama.
2. Revisar los recursos y pulsar **Deploy Blueprint**. La clave JWT se genera sola.
3. Abrir `https://<servicio>.onrender.com/api/salud`. Debe responder `{"estado":"disponible"}`.
4. Poner la dirección en `apiUrl` de `movil/src/environments/environment.prod.ts` y `frontend/src/environments/environment.prod.ts`.
5. Si la web también se publica, agregar su dirección en `CORS_ORIGENES`.

Para conectar el repositorio, Render necesita permiso en GitHub del dueño del repositorio.

## Servicio que ya existe
1. **Sacar un respaldo de la base** con `pg_dump`.
2. Conectar el servicio a este repositorio. Comandos:
   - Instalar: `cd backend && npm ci --omit=dev`
   - Iniciar: `cd backend && node migrar.js && node index.js`
3. Definir `JWT_SECRET` (32 caracteres o más) y `CORS_ORIGENES`. Se conservan las variables `DB_*`.
   Si la base usa un certificado que Node no reconoce, `DB_SSL_VERIFICAR=false` permite conectarse, con menos protección.

En una base con datos, `migrar.js` no vuelve a crear el esquema ni carga datos ficticios. Si un script falla, se deshace completo y la API no arranca.

## Antes de usar datos reales
- `DATOS_PRUEBA=false` **antes** del primer arranque: los usuarios ficticios comparten una clave conocida.
- El plan gratuito apaga la API cuando no se usa y borra la base a los 30 días. No sirve para demostrar la disponibilidad.
