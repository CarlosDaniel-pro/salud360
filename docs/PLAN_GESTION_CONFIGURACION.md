# Plan de gestión de configuración

**Estado:** propuesta de Jackeline Toapanta, pendiente de aprobación del equipo.

## Objetivo
Saber en todo momento qué versión de requisitos, modelos, código, base de datos, pruebas y documentos forma el producto, y poder reconstruirla.

## Responsables

| Rol | Persona |
| --- | --- |
| Configuración, repositorio y base de datos | Jackeline Toapanta |
| Seguridad y confiabilidad | Carlos Celi |
| Requisitos, especificación y modelo formal | Ybellise Ullauri |
| Métricas, trazabilidad y cambio de emergencia | Jorge Jaramillo |
| Aprobación de la ERS 2.0 | Jackeline Toapanta, responsable del proyecto |
| Aprobación de líneas base y cambios | Los cuatro integrantes |

## Elementos de configuración

| ID | Elemento | Ubicación | Responsable | Depende de | Estado |
| --- | --- | --- | --- | --- | --- |
| CI-01 | Requisitos (ERS) | `docs/requisitos/` | Ybellise | — | Revisión 2.0, aprobada por Jackeline Toapanta (29/12/2026) |
| CI-02 | API única | `backend/` | Carlos | CI-05 | En integración |
| CI-03 | Aplicación web | `frontend/` | Por asignar | CI-02 | En integración |
| CI-04 | Aplicación móvil | `movil/` | Jackeline | CI-02 | En integración |
| CI-05 | Base de datos | `db/` | Jackeline | CI-01 | En integración |
| CI-06 | Modelo formal | Falta crearlo | Ybellise | CI-01 | Pendiente |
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
| LB-1 | `v1.0.0` | Todos los CI aprobados antes de la MFA | Pendiente |
| LB-2 | `v1.1.0` | LB-1 más RFC-01 (MFA) | Pendiente |

**Para aprobar una línea base:**
1. Todas las ramas previstas están unidas y sin conflictos.
2. Pasan todas las pruebas, y la evidencia indica la versión evaluada.
3. La ERS, el modelo y el código dicen lo mismo.
4. No hay claves ni archivos `.env` en el repositorio.
5. Los cuatro integrantes aprueban el *pull request*.

**Para reconstruirla:** `git checkout <etiqueta>` y seguir el `README.md`.

## Control de cambios
Antes de LB-1, cada arreglo se registra como *issue*. Después, se usa la plantilla «Solicitud de cambio (RFC)»: solicitud → impacto → decisión → cambio → versión → pruebas → evidencia → nueva línea base.

| ID | Solicitud | Origen | Decisión | Versión |
| --- | --- | --- | --- | --- |
| RFC-01 | Autenticación multifactor en operaciones críticas | Enunciado del proyecto | Pendiente: requiere LB-1 aprobada | — |

## Integridad
- Git identifica cada commit con un código calculado a partir de su contenido.
- Las etiquetas publicadas no se mueven ni se reutilizan.
- No se usa `git push --force` en ramas compartidas.
