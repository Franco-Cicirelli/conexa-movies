# Conexa Movies API

API REST de películas. Están disponibles `POST /auth/signup` y `POST /auth/login`.

## Desarrollo local

Requiere Node.js 24, npm y Docker Compose.

```sh
npm ci
cp .env.example .env
# Reemplazá JWT_SECRET en .env con un secreto generado con: openssl rand -hex 32
docker compose up -d --wait postgres
npm run build
npm run db:migrate
npm run start:dev
```

`PORT` define el puerto HTTP y `DATABASE_URL` apunta a PostgreSQL. `JWT_SECRET` es obligatorio y `JWT_TTL_SECONDS` controla la vigencia del token (900 segundos por defecto). Si ya tenías un `.env`, agregale esas variables sin sobrescribir las anteriores. Mantené las credenciales reales fuera del repositorio.

Registrá un usuario y enviá el mismo email y contraseña a `POST /auth/login` para obtener el token Bearer. Un email desconocido o una contraseña incorrecta devuelven el mismo `401`.

Para crear un administrador, configurá `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env` y ejecutá `npm run db:seed:admin` después de compilar y migrar. Repetir el seed no cambia una cuenta ADMIN existente ni convierte una cuenta USER en ADMIN.

## API y pruebas

- [Swagger UI](http://localhost:3000/docs)
- [OpenAPI exportado](docs/openapi.json)
- [Colección de Postman](docs/conexa-movies.postman_collection.json)

`npm test` ejecuta las pruebas unitarias y `npm run lint` revisa el código.
Para probar el endpoint contra una base aislada, con la aplicación de desarrollo detenida:

```sh
docker compose up -d --wait postgres-test
export DATABASE_URL=postgresql://conexa:conexa@127.0.0.1:5433/conexa_test
export ADMIN_EMAIL=endpoint-tests@example.com ADMIN_PASSWORD=endpoint-tests-password
npm run db:migrate
npm run db:seed:admin
npm start
```

En otra terminal, ejecutá `npm run test:e2e`. Si cambiaste las variables del ejemplo, exportá también las mismas credenciales de prueba y `DATABASE_URL` en esa terminal; si la API usa otro puerto, indicá su URL con `TEST_BASE_URL`.
