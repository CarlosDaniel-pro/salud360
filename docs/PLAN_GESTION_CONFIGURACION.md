# Plan de gestión de configuración

**Estado:** aprobado por el grupo el 29 de diciembre de 2026.

## Objetivo
Saber en todo momento qué versión de requisitos, modelos, código, base de datos, pruebas y documentos forma el producto, y poder reconstruirla.

## Responsables

| Integrante | Función | Responsabilidades |
| --- | --- | --- |
| Jackeline Mishell Toapanta Loján | Responsable de configuración | Repositorio, ramas, versiones, inventario, base de datos y registro de solicitudes de cambio |
| Carlos Daniel Celi Sagbay | Responsable de seguridad y confiabilidad | Controles de la API, pruebas de seguridad y disponibilidad |
| Ybellise Emely Ullauri Sanchez | Responsable de requisitos y modelado | ERS, especificación formal, modelo y requisitos contradictorios |
| Jorge Sebastian Jaramillo Delgado | Responsable de métricas y trazabilidad | Indicadores, matriz de trazabilidad y cambio de emergencia |

Los cuatro integrantes aprueban en conjunto los requisitos, las solicitudes de cambio y las líneas base.

## Elementos de configuración

| ID | Elemento | Ubicación | Responsable | Depende de | Estado |
| --- | --- | --- | --- | --- | --- |
| CI-01 | Requisitos (ERS) | `docs/requisitos/` | Ybellise | — | Revisión 2.0, aprobada por el grupo (29/12/2026) |
| CI-02 | API única | `backend/` | Carlos | CI-05 | En integración |
| CI-03 | Aplicación web | `frontend/` | Jackeline | CI-02 | En integración |
| CI-04 | Aplicación móvil | `movil/` | Jackeline | CI-02 | En integración |
| CI-05 | Base de datos | `db/` | Jackeline | CI-01 | En integración |
| CI-06 | Modelo formal | `modelo/` | Ybellise | CI-01 | En revisión, rama `ybellise/modelo-formal` |
| CI-07 | Pruebas | `backend/test/`, archivos `.spec.ts`, `pruebas/` | Cada autor | CI-02, CI-03, CI-05 | En integración |
| CI-08 | Informes y evidencias | `docs/`, `evidencias/` | Todos | Todos | En elaboración |

Un elemento pasa por: **en elaboración → en revisión → aprobado → en línea base**. Después de la línea base solo cambia con un RFC.

## Nombres

| Qué | Formato | Ejemplo |
| --- | --- | --- |
| Rama | `persona/tema` | `jackeline/base-datos` |
| Commit | `tipo(parte): qué cambia` | `feat(db): aplica las reglas de citas` |
| Script de base | número de orden y tema | `04_reglas_negocio.sql` |
| Solicitud de cambio | `RFC-NN` | `RFC-01` |
| Versión | `vMAYOR.MENOR.PARCHE` | `v1.0.0` |

Tipos de commit: `feat`, `fix`, `docs`, `test`, `chore`, `merge`.

## Ramas
- `main`: solo versiones aprobadas. Nadie sube cambios directamente.
- `persona/tema`: trabajo de cada integrante.
- `jackeline/integracion`: une y prueba las ramas antes de llegar a `main`.
- Cada unión a `main` se hace con un *pull request* revisado por otro integrante.
- Un script de `db/` ya incluido en una línea base no se edita: se agrega otro con el número siguiente.

## Líneas base

| Línea base | Etiqueta | Contenido | Estado |
| --- | --- | --- | --- |
| Punto de partida | `v0.0-original` | Código recibido | Etiqueta existente; no es línea base |
| LB-1 | `v1.0.0` | Todos los CI aprobados antes de la MFA | Pendiente: pull request n.º 1 abierto |
| LB-2 | `v1.1.0` | LB-1 más RFC-01 (MFA) | Pendiente |

**Para aprobar una línea base:**
1. Todas las ramas previstas están unidas y sin conflictos.
2. Pasan todas las pruebas, y la evidencia indica la versión evaluada.
3. La ERS, el modelo y el código dicen lo mismo.
4. No hay claves ni archivos `.env` en el repositorio.
5. Los cuatro integrantes aprueban el *pull request*.

**Avance de la LB-1 al 29 de diciembre de 2026:**

| Criterio | Estado |
| --- | --- |
| 1. Integración | Cumplido: el pull request n.º 1 no tiene conflictos |
| 2. Pruebas | Cumplido: `evidencias/correcciones/pruebas_automaticas.txt` |
| 3. Coherencia | El modelo y el código coinciden en `evidencias/modelo/`; pendiente unir la rama `ybellise/modelo-formal` |
| 4. Secretos | Cumplido: el repositorio no contiene claves ni archivos `.env` |
| 5. Aprobación | Pendiente: revisión del pull request n.º 1 |

**Para reconstruirla:** `git checkout <etiqueta>` y seguir el `README.md`.

## Control de cambios
Antes de LB-1, cada arreglo se registra como *issue*. Después, se usa la plantilla «Solicitud de cambio (RFC)»: solicitud → impacto → decisión → cambio → versión → pruebas → evidencia → nueva línea base.

| ID | Solicitud | Origen | Decisión | Versión |
| --- | --- | --- | --- | --- |
| RFC-01 | Autenticación multifactor en operaciones críticas | Enunciado del proyecto | Propuesta: aceptar. Implementada en rama ([expediente](cambios/RFC-01_MFA.md)); falta aprobar la LB-1 y el cambio | v1.1.0 (prevista) |
| RFC-02 | Borrado definitivo del historial a pedido del paciente | Sugerencia para el requisito contradictorio | Propuesta: rechazarla, porque contradice RF_10 (CE-4 del modelo). Pendiente la aprobación del grupo | — |

## Integridad
- Git identifica cada commit con un código calculado a partir de su contenido.
- Las etiquetas publicadas no se mueven ni se reutilizan.
- No se usa `git push --force` en ramas compartidas.
