# Conexa Movies

API de películas con NestJS, TypeORM y PostgreSQL.

## Contrato del CI/CD

Cuando incorpores la API, versioná `package.json` y `package-lock.json` con Node 24 (también en `engines.node`). Exponé los scripts `lint`, `build`, `test`, `test:e2e`, `db:migrate` y `start:prod`. Los scripts de pruebas deben aceptar `--runInBand`. El CI instala dependencias, verifica lint, compila, ejecuta las unitarias, aplica migraciones a PostgreSQL 16 y corre las E2E. La suite E2E debe usar datos simulados para SWAPI y la base aislada que recibe por `DATABASE_URL_TEST`.

En Heroku, `start:prod` arranca la API compilada y escucha en `0.0.0.0` y el `PORT` de la plataforma. `db:migrate` debe ejecutar las migraciones compiladas usando `DATABASE_URL` y dependencias de producción. Configurá TypeORM con `synchronize: false` y la conexión de producción con SSL siguiendo la documentación del proveedor. Heroku ejecuta el build de npm y usa la fase `release` del `Procfile` para migrar antes de activar la versión. [Heroku Node.js](https://devcenter.heroku.com/articles/nodejs-classic-buildpack-builds) · [Heroku Postgres y SSL](https://devcenter.heroku.com/articles/connecting-heroku-postgres) · [Release Phase](https://devcenter.heroku.com/articles/release-phase)

## Activación en Heroku

1. Con una sesión de Heroku, creá una app Cedar o seleccioná una existente con buildpack Node.js. El despliegue usa Heroku Git. [Deploying with Git](https://devcenter.heroku.com/articles/git)
2. Adjuntá Heroku Postgres. `essential-0` es un plan pago. Heroku asigna `DATABASE_URL` automáticamente al conectar la primera base. [Heroku Postgres](https://devcenter.heroku.com/articles/heroku-postgresql)

   ```bash
   heroku addons:create heroku-postgresql:essential-0 --app NOMBRE_APP
   ```
3. Configurá `JWT_SECRET` en la app. En GitHub, creá el entorno `production` y cargá allí el secret `HEROKU_API_KEY`. Cargá `HEROKU_APP_NAME` como variable del repositorio. Limitá el entorno de GitHub a `main`.
4. Rutas de deploy habilitadas en `main` por push o ejecución manual del workflow. El job se ejecuta con CI en verde y `HEROKU_APP_NAME` configurado. Verificá el resultado de las migraciones en el historial de releases de Heroku y abrí `/docs` cuando la API esté activa.

El manifiesto `app.json` describe los recursos para un setup basado en manifiesto. Para una app que se crea manualmente, usá los pasos anteriores.

[Flujo de ramas y reglas](CONTRIBUTING.md)
