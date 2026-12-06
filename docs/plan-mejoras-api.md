# Plan de mejoras de Conexa Movies API

El objetivo es medir la API, reducir consultas repetidas y limitar el impacto de tráfico excesivo o fallos de SWAPI. Cada etapa se entrega en un PR independiente hacia `develop`, con pruebas locales y un criterio de aceptación. Este plan no modifica producción.

| Etapa | Alcance | Criterio de aceptación |
| --- | --- | --- |
| 1.0 [Guía para agentes](../AGENTS.md) | Explicar los módulos, las reglas de diseño, el flujo Git y la estrategia de pruebas. | Otra persona puede encontrar el punto de entrada, correr las pruebas y entregar un cambio sin romper el contrato. |
| 1.1 Observabilidad | Logs JSON a stdout con ID de solicitud, ruta normalizada, estado y latencia. Medir tráfico HTTP, latencia, errores y sincronizaciones de SWAPI (duración, resultado y conteos). Definir dónde consultar las métricas; si se exponen por HTTP, restringir el acceso. | Una petición y un fallo simulado de SWAPI se pueden rastrear sin loguear credenciales, tokens ni datos personales. Las etiquetas tienen cardinalidad limitada: no incluyen IDs, IPs ni URLs crudas. Registrar una línea base de latencia y errores. |
| 2 Caché en memoria | Cachear solo `GET /movies` por `page` y `limit` ya validados. Definir TTL y capacidad máximos; empezar con 30 s y 200 entradas como valores de prueba, no como SLA. Invalidar después del commit de alta, edición, baja y sync que aplique cambios. No cachear errores. | Tests de hit, miss, expiración, límite e invalidación. Una lectura empezada antes de una escritura no puede repoblar la caché invalidada. Medir hit rate y latencia contra la línea base. |
| 3 Rate limiter | Empezar con límites configurables por IP para signup/login y por identidad autenticada para sync, más estricto que los límites generales. Verificar el proxy de Heroku antes de usar la IP reenviada y acotar las entradas del limitador. | La primera petición sobre la cuota recibe `429` con `Retry-After`; al vencer la ventana vuelve a permitirse. Probar independencia entre clientes y que un `X-Forwarded-For` falsificado no permita evadir el límite. Actualizar OpenAPI y Postman si cambia el contrato. |
| 4 Circuit breaker y retries | Aplicarlo solo al GET externo de SWAPI, no a la escritura en PostgreSQL. Reintentar únicamente fallos transitorios (red, timeout o errores seleccionados del proveedor), con backoff exponencial, jitter y un presupuesto total que incluya intentos y esperas. No reintentar payload inválido ni otros fallos permanentes; respetar `Retry-After` si corresponde y entra en el presupuesto. Implementar estados cerrado, abierto y semiabierto con una sola sonda. | Probar recuperación transitoria, agotamiento del presupuesto, apertura sin llamada externa y cierre tras una sonda exitosa. Mantener los `502`/`504` actuales según el fallo y documentar el código del circuito abierto (propuesta: `503`). El listado local sigue disponible. |
| 5 Single-flight | Agrupar misses simultáneos de la misma clave del listado en un único trabajo en curso. Páginas distintas no se bloquean. Al invalidar, las peticiones nuevas no deben unirse a un trabajo de la generación anterior. | Un lote de peticiones de la misma página dispara una sola consulta al repositorio. Si falla, todas reciben el error, se limpia el trabajo pendiente y la siguiente petición vuelve a intentarlo. Probar también invalidación concurrente. |

## Límites operativos

La caché, el rate limiter y single-flight en memoria operan **por proceso**: se reinician con el dyno y no comparten estado entre réplicas. Con varios dynos, una escritura invalida solo la caché del proceso que la ejecutó; las demás pueden devolver datos anteriores hasta que venza el TTL. Si se requiere invalidación inmediata o cuotas globales, decidir el mecanismo distribuido antes de escalar, no por anticipado.

Para cerrar cada etapa: lint, build y unitarias, pruebas HTTP sobre PostgreSQL aislado y SWAPI simulado cuando corresponda. Usar carga local controlada para comparar latencia, consultas a PostgreSQL, uso de memoria y errores antes y después, sin generar tráfico de prueba en producción.

## Línea base local

Con Node 24, PostgreSQL de pruebas y una sola instancia: 20 solicitudes de calentamiento y luego 100 solicitudes secuenciales a `GET /movies?page=1&limit=20`. Antes de la caché: p50 **1,14 ms**, p95 **1,51 ms**, **0 errores**. No es un objetivo de producción.

Misma prueba con caché caliente: p50 **0,44 ms**, p95 **0,71 ms**, **0 errores**. Las solicitudes de la página caliente no ejecutan consultas al repositorio; los contadores hit/miss se consultan en las métricas internas.
