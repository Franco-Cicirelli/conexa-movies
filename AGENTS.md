# Trabajar en Conexa Movies API

## Cómo funciona

API REST en NestJS/Express, TypeScript estricto y Node.js 24. PostgreSQL es la fuente de verdad. TypeORM usa migraciones; no habilites la sincronización automática del esquema.

- [auth](src/auth) registra usuarios, verifica contraseñas con Argon2id, emite JWT y aplica autenticación y rol mediante guards. [users](src/users) persiste las cuentas y contiene el seed explícito de ADMIN.
- [movies](src/movies) distingue listado público, detalle para USER y alta, edición, baja y sincronización para ADMIN. Conservá esta matriz: ADMIN no hereda automáticamente los permisos de USER.
- [swapi](src/swapi) obtiene y valida el catálogo externo. Las lecturas de películas consultan PostgreSQL, no SWAPI. La sincronización es idempotente por UID y respeta ediciones y bajas locales.
- [README](README.md) explica el arranque y la evaluación. [OpenAPI](docs/openapi.json) se exporta desde la API y [Postman](docs/conexa-movies.postman_collection.json) refleja los endpoints públicos y protegidos.

## Diseño y cambios

- **SOLID:** mantené controllers y guards enfocados en HTTP y acceso, servicios en casos de uso, repositorios en persistencia y clientes externos en integración. Inyectá colaboradores donde haga falta sustituir una dependencia real; no agregues una interfaz por clase. Los sustitutos deben respetar el contrato y sus fallos.
- **Clean Architecture pragmática:** la lógica de negocio no debe depender de Express ni de los detalles de SWAPI. Validá y traducí datos externos en el adaptador. Concentrá SQL y transacciones en repositorios, sin reorganizar todo el proyecto para un cambio puntual.
- **DRY:** reutilizá validaciones, proyecciones y reglas que tengan el mismo significado. No unifiques casos que coinciden solo por casualidad.
- **YAGNI:** implementá el caso actual y medí antes de sumar capas, infraestructura o configuraciones. No agregues Redis, colas ni nuevas dependencias por anticipado.
- Preservá los contratos, los datos existentes y el resultado ante errores y concurrencia. No registres secretos, contraseñas, tokens ni cuerpos sensibles. Nunca commitees el PDF del plan ni archivos de entorno locales.

## Testing

| Nivel | Qué verificar |
| --- | --- |
| Unitario | Reglas, validación, mapeos y errores; sustituí I/O y usá un reloj controlado para TTL, ventanas y retries. |
| Integración | Persistencia real con PostgreSQL aislado: migraciones, restricciones, transacciones y operaciones concurrentes. Usá SWAPI simulado para fallos reproducibles. |
| Funcional / E2E | Probá cada endpoint terminado por HTTP: caso exitoso, entradas inválidas y estados de error relevantes, autenticación y permisos. Para cambios de contrato, verificá también Swagger/OpenAPI y Postman. |

Corré `npm run lint`, `npm run build` y `npm test`. Para la suite HTTP usá `npm run test:e2e:verify` con la base y las variables aisladas indicadas en el [README](README.md#pruebas). `npm run test:coverage` genera LCOV unitario. No uses producción para pruebas automatizadas. Actualizá OpenAPI y Postman cuando cambie el contrato.

## Flujo de entrega

Seguí [CONTRIBUTING.md](CONTRIBUTING.md): actualizá `develop`, creá una rama por tarea y abrí un PR a `develop` con alcance y evidencia de las pruebas locales. Integrá mediante squash cuando los checks estén verdes. El [workflow](.github/workflows/ci-cd.yml) solo despliega a Heroku desde `main` con la configuración de producción habilitada.
