# Conexa Movies API

API REST de películas. El primer endpoint disponible es `POST /auth/signup`.

## Desarrollo local

Requiere Node.js 24, npm y Docker Compose.

```sh
npm ci
cp .env.example .env
docker compose up -d --wait postgres
npm run build
npm run db:migrate
npm run start:dev
```

`PORT` define el puerto HTTP y `DATABASE_URL` apunta a PostgreSQL. Mantené las credenciales reales fuera del repositorio.

## API y pruebas

- [Swagger UI](http://localhost:3000/docs)
- [OpenAPI exportado](docs/openapi.json)
- [Colección de Postman](docs/conexa-movies.postman_collection.json)

`npm test` ejecuta las pruebas unitarias y `npm run lint` revisa el código.
Para probar el endpoint contra una base aislada, con la aplicación de desarrollo detenida:

```sh
docker compose up -d --wait postgres-test
export DATABASE_URL=postgresql://conexa:conexa@127.0.0.1:5433/conexa_test
npm run db:migrate
npm start
```

En otra terminal, ejecutá `npm run test:e2e`. Si la API usa otro puerto, indicá su URL con `TEST_BASE_URL`.
