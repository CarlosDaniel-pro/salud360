# RFC-01: segundo factor en las operaciones críticas

**Responsable:** Jorge Jaramillo. **Estado:** implementado y probado en rama; falta la aprobación del grupo.

## Solicitud
Incorporar autenticación multifactor en todas las operaciones críticas. Las sesiones existentes deben seguir siendo compatibles y no puede bajar la disponibilidad comprometida (RNF_04).

**Línea base de partida:** candidata a LB-1, commit `e12e846` (`main` más el modelo formal del pull request n.º 2). Todavía no tiene la etiqueta `v1.0.0`.

## Impacto

| Área | Impacto |
| --- | --- |
| Requisitos | RF_02 agrega una condición a toda operación que cambia datos. La ERS 2.0 no incluye la MFA, el reporte por período ni los avisos de citas: van en la ERS 2.1 |
| Riesgos | R3 y R4 bajan: con la contraseña robada no se pueden cambiar datos. Aparecen dos riesgos (ver abajo) |
| Modelo formal | Sin cambios. El modelo no representa el inicio de sesión. La MFA solo agrega una condición previa: no habilita ninguna operación nueva sobre citas o historiales |
| Base de datos | `db/08_mfa_notificaciones.sql` agrega dos tablas. No modifica las existentes |
| API, web y app | CI-02, CI-03 y CI-04 |
| Pruebas | 14 nuevas en la API, 5 en la web y 3 en la app |
| Disponibilidad | El código se calcula en el servidor. No depende de correo, SMS ni otro servicio |

## Decisión
**Aceptar**, con códigos temporales TOTP (RFC 6238), los de Google Authenticator y aplicaciones similares.

| Alternativa | Motivo |
| --- | --- |
| Código por SMS o correo | Descartada: si el proveedor falla, nadie puede trabajar. También tiene costo |
| Pedir el código al iniciar sesión | Descartada: obligaría a cerrar las sesiones abiertas |
| **TOTP al hacer la primera operación crítica** | **Elegida:** funciona sin Internet en el teléfono y conserva las sesiones |

## Cómo funciona
1. **Operación crítica** es toda petición que cambia datos (`POST`, `PUT`, `PATCH`, `DELETE`), el mismo criterio que usa la auditoría. Una ruta nueva también exige el código, salvo que se exceptúe en `seguridad/permisos.js`. Hoy hay tres excepciones: activar la MFA, verificar el código y marcar avisos como leídos.
2. Sin una verificación reciente, la API responde **403** con `MFA_REQUERIDA` o `MFA_SIN_CONFIGURAR`. No usa 401, porque los clientes cerrarían la sesión.
3. La web y la app piden el código y repiten la operación, sin perder lo escrito.
4. `POST /api/mfa/verificar` entrega un token que permite operaciones críticas durante 30 minutos (`MFA_VIGENCIA_MINUTOS`). Conserva el vencimiento de la sesión.

**Protecciones:** pide la contraseña para registrar un teléfono; el secreto se guarda cifrado (AES-256-GCM); cada código sirve una vez; cinco errores bloquean 15 minutos; todo queda en la auditoría.

**Teléfono perdido:** el administrador lo restablece desde Médicos o Recepcionistas. Si lo pierde el único administrador, el responsable de la base ejecuta `DELETE FROM mfa_usuario WHERE id_usuario = ...`.

## Qué cambió y qué quedó igual

| Cambió | Quedó igual |
| --- | --- |
| Crear, editar, atender, cancelar o dar de baja pide el código | Iniciar sesión y consultar |
| El token puede incluir la hora de verificación | Los tokens emitidos antes siguen sirviendo hasta su vencimiento |
| Dos tablas nuevas | Las 13 tablas y todos los triggers anteriores |
| Menú de la web en teléfonos | Menú de la web en escritorio |
| El reporte y los avisos son funciones nuevas | Permisos por rol y pertenencia |

Las 45 pruebas anteriores de la API conservan sus comprobaciones. Solo cambió su preparación: ahora verifican un código antes de empezar.

## Pruebas
Versión evaluada: `7d2a3da`. Evidencia: `evidencias/rfc-01/`.

| Prueba | Antes (`e12e846`) | Después (`7d2a3da`) |
| --- | --- | --- |
| API | 45 de 45 | 59 de 59 |
| Web | No repetida | 15 de 15 |
| App | No repetida | 20 de 20 |
| Ataques rechazados | 10 de 10 | 10 de 10 |
| 1500 operaciones al azar | No repetida | Ninguna violó las propiedades del modelo |
| P95 con 200 usuarios, mediana de tres ensayos | 8,88 ms | 11,58 ms |
| Solicitudes con error bajo carga | 0 % | 0 % |
| Fallos visibles y tiempo caído (ocho fallos en 540 s) | 5 y 24,3 s | 5 y 24,3 s |
| Disponibilidad en laboratorio | 95,5 % | 95,5 % |
| Compatibilidad en Chrome y Edge | No medida | 20 de 20 recorridos |

Los tres ensayos con 200 usuarios dieron un P95 de 8,83 a 13,3 ms antes y de 8,13 a 14,1 ms después. Los rangos se cruzan: no se demuestra una pérdida relevante. La carga solo hace consultas y el experimento no demuestra el 95 % mensual.

**Falta:** usabilidad con personas (`docs/PRUEBA_USABILIDAD.md`), la app en un teléfono Android y el análisis de SonarQube.

## Riesgos nuevos

| Riesgo | Tratamiento |
| --- | --- |
| Durante 30 minutos, un token robado permite operaciones críticas | Reducir `MFA_VIGENCIA_MINUTOS`. El token sigue en `localStorage` |
| Quien robe la contraseña **antes** de que el usuario active la MFA puede registrar su propio teléfono | Pedir a todos que la activen el primer día. La auditoría registra cada activación |

## Para publicar
1. Aprobar la LB-1 y crear `v1.0.0`. Después, unir este cambio y crear `v1.1.0`.
2. Definir `MFA_CLAVE` antes del primer uso. Si cambia después, todos deben configurar otra vez su aplicación.
3. Publicar la API y la web a la vez. `migrar.js` aplica el script 08. Una app instalada sin actualizar solo podrá consultar.

**Para volver atrás:** `git revert` de la unión. Las dos tablas nuevas pueden quedarse: la versión anterior no las usa.
