# Arquitectura

Cliente-servidor con una sola API. La web y la app móvil no acceden a la base de datos.

```mermaid
flowchart TB
  web["Web: Angular 21"] -- HTTPS, JSON y token --> seg
  app["App móvil: Ionic y Capacitor"] -- HTTPS, JSON y token --> seg
  subgraph api["backend/ : Node.js y Express 5"]
    seg["seguridad/"] --> rutas["rutas/"]
    rutas --> servicios["servicios/"]
    rutas --> datos["datos/"]
  end
  datos --> bd[("PostgreSQL")]
  app -.-> maps["Google Maps y WhatsApp"]
```

| Capa | Responsabilidad | No debe |
| --- | --- | --- |
| `seguridad/` | Sesión, roles, pertenencia, límite de intentos, auditoría y mensajes de error | Contener reglas clínicas |
| `rutas/` | Recibir la petición y responder | Contener SQL |
| `servicios/` | Reglas que no necesitan la base: choques de horario y horas libres | Conocer HTTP o la base |
| `datos/` | Consultas y transacciones | Decidir permisos |
| Base de datos | Restricciones y triggers: última defensa de las reglas | — |

## Decisiones

- **Una API para los dos clientes.** Antes la app usaba `backend-movil`, con sus propias reglas y sin los controles de seguridad. Dos API permitían que un mismo dato se tratara de dos formas.
- **Reglas de citas en la base.** Dos peticiones simultáneas pueden pasar una validación hecha solo en la API.
- **Negar por defecto.** Una ruta que no está en `seguridad/permisos.js` no funciona, y PU-01 lo comprueba.
- **Segundo factor por defecto.** Toda ruta que cambia datos exige un código temporal, salvo excepción expresa en `seguridad/permisos.js` (MFA-02 lo comprueba). Detalle: `cambios/RFC-01_MFA.md`.
- **Rutas públicas aparte.** `/api/publico/...` entrega solo especialidades, nombres de médicos y horarios.

## Agregar una función

1. Consulta en `datos/`. 2. Ruta en `rutas/`. 3. Permiso en `seguridad/permisos.js`. 4. Prueba en `test/`.

## Limitaciones

- El límite de intentos se guarda en memoria: se reinicia con el servidor.
- La API es una sola instancia y necesita un supervisor que la reinicie.
- La web carga Bootstrap y los iconos desde Internet.
- En la web, algunas pantallas llaman a la API directamente y no a través de un servicio.
