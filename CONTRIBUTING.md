# Flujo de ramas

Usá un nombre descriptivo en minúsculas, separado por guiones.

| Rama | Punto de partida | Destino del PR |
| --- | --- | --- |
| `feature/explained-feature` | `develop` | `develop` |
| `fix/duplicate-email` | `develop` para un fix normal, `release/*` para estabilización o `main` para un hotfix | La rama de partida |
| `enhancement/movie-pagination` | `develop` | `develop` |
| `release/1.0.0` | `develop` | `main` |
| `main` | Producción | `develop` para reincorporar releases y hotfixes |
| `develop` | Integración | Creá `release/*` desde esta rama para cada promoción |

Usá squash merge para las tareas de `develop` una vez que pasen las verificaciones. Usá un merge commit al promover un release a `main` o reincorporar `main` a `develop` para conservar el historial compartido. GitHub Actions valida los nombres y destinos del PR. La política admite contribuciones desde forks a `develop` y reserva los PR hacia `main` y `release/*` a ramas del repositorio.

## Activación en GitHub

Una vez publicado el primer commit, creá `develop` desde `main`. Desde **Settings → Rules → Rulesets → New ruleset → Import a ruleset** importá [protected-branches.json](.github/rulesets/protected-branches.json). También podés aplicarlo con una sesión que tenga permisos de administración.

```bash
gh api --method POST repos/Franco-Cicirelli/conexa-movies/rulesets \
  --input .github/rulesets/protected-branches.json
```

El ruleset exige PR, resolución de conversaciones y los checks `Branch policy` y `CI verification`. También protege `main`, `develop` y `release/*` de borrados y force push. El mínimo de aprobaciones es cero para permitir el trabajo individual. Podés ajustarlo cuando se incorporen revisores.
