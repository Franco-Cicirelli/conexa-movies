# Conexa Movies API

API REST de películas con NestJS, Express, TypeScript y PostgreSQL. Las películas se leen del catálogo local; los administradores pueden importar y actualizar el catálogo desde SWAPI.

## Arranque local

Requiere Node.js 24, npm y Docker Compose.

```sh
npm ci
test -f .env || cp .env.example .env
# En .env configurá JWT_SECRET con un secreto generado por openssl rand -hex 32.
# Configurá también ADMIN_EMAIL y ADMIN_PASSWORD para el seed.
docker compose up -d --wait postgres
npm run build
npm run db:migrate
npm run db:seed:admin
npm run start:dev
```

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL. El ejemplo apunta a la base local en el puerto 5432. |
| `PORT` | Puerto HTTP; por defecto 3000. |
| `JWT_SECRET` | Secreto de firma obligatorio. No lo publiques. |
| `JWT_TTL_SECONDS` | Vigencia del token, 900 segundos por defecto. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credenciales usadas solo al ejecutar el seed. |
| `SWAPI_BASE_URL` | Base de [SWAPI](https://www.swapi.tech/api/films); por defecto `https://www.swapi.tech/api`. |

El seed es idempotente: no modifica una cuenta ADMIN existente y rechaza un email que ya pertenece a un USER.

## Contrato y recorrido de evaluación

[Swagger UI local](http://localhost:3000/docs) · [OpenAPI](docs/openapi.json) · [Colección Postman](docs/conexa-movies.postman_collection.json)

| Método y ruta | Acceso | Éxito |
| --- | --- | --- |
| `POST /auth/signup` | Público | `201` con `id`, `email` y `role: USER` |
| `POST /auth/login` | Público | `200` con `accessToken`, `tokenType` y `expiresIn` |
| `GET /movies` | Público | `200` con el catálogo paginado |
| `GET /movies/:id` | USER | `200` con el detalle |
| `POST /movies` | ADMIN | `201` con la película creada |
| `PATCH /movies/:id` | ADMIN | `200` con la película editada |
| `DELETE /movies/:id` | ADMIN | `204` sin cuerpo |
| `POST /movies/sync` | ADMIN | `200` con `received` y `applied` |

1. Iniciá sesión como ADMIN y ejecutá `POST /movies/sync` dos veces. Sin cambios en SWAPI, la segunda devuelve `applied: 0`.
2. Registrá un USER y obtené su token. Consultá el listado (`page=1`, `limit=20` por defecto; máximo 100) y usá uno de los UUID para consultar el detalle. Intentá editarlo como USER: devuelve `403`.
3. Volvé al token ADMIN para crear, editar y eliminar una película. El detalle sigue reservado a USER: con ADMIN devuelve `403`.

En Swagger, pegá el token sin el prefijo `Bearer` en **Authorize**. En Postman, completá `userToken`, `adminToken` y `movieId` según la operación. En una API ya sincronizada, las ediciones y bajas administrativas de películas importadas se conservan en futuras sincronizaciones. Si SWAPI falla o agota el tiempo de espera, la sincronización devuelve `502` o `504`; el listado local sigue disponible.

## Pruebas

```sh
npm run lint
npm run build
npm test
npm run test:coverage  # Genera coverage/lcov.info para la suite unitaria.
```

Para correr toda la suite HTTP contra PostgreSQL aislado (incluye un proveedor SWAPI simulado, sin llamadas externas):

```sh
docker compose up -d --wait postgres-test
export DATABASE_URL=postgresql://conexa:conexa@127.0.0.1:5433/conexa_test
export ADMIN_EMAIL=endpoint-tests@example.com ADMIN_PASSWORD=endpoint-tests-password
export JWT_SECRET=local-e2e-secret PORT=3107
npm run build
npm run test:e2e:verify
```

El verificador migra la base, crea el ADMIN, arranca y detiene su propia API y compara el OpenAPI en ejecución con el versionado. Si la API de pruebas ya está corriendo, usá `TEST_BASE_URL` y `npm run test:e2e` con las mismas variables.

## Integración y despliegue

El [flujo de ramas](CONTRIBUTING.md) define los PR hacia `develop`. GitHub Actions corre lint, build, unitarias y E2E sobre PostgreSQL 17. El despliegue solo se habilita desde `main` tras pasar CI y con la variable de repositorio `HEROKU_APP_NAME` y el secreto `HEROKU_API_KEY` del entorno `production`.

La app en Heroku necesita Heroku Postgres (`DATABASE_URL`), `NODE_ENV=production` y `JWT_SECRET`. En producción la conexión PostgreSQL usa TLS; el [Procfile](Procfile) ejecuta las migraciones en la fase `release`. El seed de administrador es un comando explícito y no se ejecuta durante el despliegue.

## Observabilidad

La API emite logs JSON con ruta, estado, duración e ID de solicitud generado por el servidor. Usá el encabezado `X-Request-Id` para buscar el evento HTTP en stdout o en los logs de Heroku. No se registran cuerpos ni credenciales.

`GET /internal/metrics` (Bearer ADMIN) devuelve acumulados por proceso de tráfico, latencia y sincronización. Cada serie incluye `count`, `totalMs` y `maxMs`; el promedio es `totalMs / count`. Los acumulados se reinician cuando se reinicia el proceso y no se suman automáticamente entre dynos.

## Límites de solicitudes

Por proceso y ventana de 60 segundos: `AUTH_RATE_LIMIT_PER_MINUTE` (30) se aplica por IP, con cuotas independientes para registro e inicio de sesión; `SYNC_RATE_LIMIT_PER_MINUTE` (12) se aplica por ID de ADMIN autenticado. Un límite devuelve `429` con `Retry-After` en segundos.

Por defecto se usa la IP del socket y no se confía en cabeceras reenviadas. Activá `RATE_LIMIT_TRUST_HEROKU_ROUTER=true` **solo** en un dyno Common Runtime accesible exclusivamente por el [router de Heroku](https://devcenter.heroku.com/articles/http-routing#heroku-headers), que agrega a la derecha la IP que observó. Los valores previos de la cabecera no se usan. Si hay un proxy adicional, la cuota puede agrupar a sus clientes en su IP.

La importación dedica hasta 5 segundos a SWAPI incluyendo backoff y jitter, con un máximo de tres intentos de hasta 1,8 segundos cada uno para fallos transitorios. Un payload inválido no se reintenta. Después de tres fallos consecutivos de sincronización atribuibles a SWAPI, el circuito se abre por 30 segundos y devuelve `503` sin contactar al proveedor. Después deja pasar una sola sonda; el listado local no depende del circuito.

## Caché del catálogo

El listado público guarda hasta 200 combinaciones de página y tamaño por 30 segundos en cada proceso. Tras una escritura exitosa, se descartan las entradas locales. Las solicitudes simultáneas de la misma página comparten una sola consulta en curso; las demás páginas pueden cargarse por separado. Las métricas internas muestran `hit`, `miss` (carga iniciada) y `joined` (petición que compartió una carga pendiente).
