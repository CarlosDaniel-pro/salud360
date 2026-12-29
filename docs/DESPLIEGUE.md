# Publicar la API

`render.yaml` crea la API y una base PostgreSQL en Render. Al arrancar, `backend/migrar.js` ejecuta los scripts de `db/` que falten, así que no hay que correrlos a mano.

## Servicio publicado

| Dato | Valor |
| --- | --- |
| Dirección | `https://salud360-api-haj7.onrender.com/api` |
| Cuenta de Render | Jackeline Toapanta |
| Código | `Jackssuwu/salud360-despliegue`, copia privada de `backend/`, `db/` y `render.yaml` |
| Publicado | 29 de diciembre de 2026, con datos ficticios |
| Base de datos | Plan gratuito: vence alrededor del 28 de enero de 2027 |

- Un cambio en este repositorio no se publica solo: hay que copiarlo al repositorio de despliegue.
- Tras un rato sin uso, la primera petición puede tardar 50 segundos o más. Antes de una demostración, abrir `/api/salud` y esperar la respuesta.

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
