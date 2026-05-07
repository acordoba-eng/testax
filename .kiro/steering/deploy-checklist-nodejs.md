---
inclusion: manual
description: Checklist y lecciones aprendidas del deploy de apps Node.js al template Embryo (ECS + ALB compartido). Usar como referencia al subir nuevas apps.
---

# Deploy Checklist — App Node.js al Template Embryo (ECS + ALB compartido)

Lecciones aprendidas del deploy de `front-review-perfiles` (Node.js puro, Sprint Review).
Usar como referencia al subir cualquier app nueva al sandbox AWS con el template Embryo.

---

## 1. Requisitos mínimos que el pipeline Embryo espera

### `package.json` obligatorio
El job `validate` del pipeline Embryo (`/embryo/base/validate.yml`) busca un archivo de manifiesto para detectar el stack:
- Node.js → `package.json`
- Python → `pyproject.toml` o `requirements*.txt`
- .NET → `*.sln` / `*.csproj`

**Sin `package.json`, el pipeline falla con:** `[repo] No se detecta Node (package.json)...`

**Fix:** Crear un `package.json` mínimo aunque la app no use npm:
```json
{
  "name": "mi-app",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "build": "echo \"No build step\" && exit 0",
    "test": "echo \"No tests\" && exit 0"
  },
  "engines": { "node": ">=20.0.0" }
}
```

---

## 2. Puerto obligatorio: 8000

El contrato del template Embryo y del ALB compartido es puerto **8000**. Consistente en:
- `server.js`: `const PORT = process.env.PORT || 8000`
- `Dockerfile`: `EXPOSE 8000`, `HEALTHCHECK ... localhost:8000`
- `terraform/env/dev.tfvars`: `container_port = 8000`

---

## 3. Health endpoint obligatorio

El ALB health checker va **directo al contenedor** (no pasa por el subpath). Debe responder:
- `GET /health/` → 200
- `GET /health` → 200 (sin redirect)

**Implementación Node.js:**
```javascript
const healthPaths = ["/health", "/health/", "/health/live", "/health/ready"];
if (healthPaths.includes(url.pathname)) {
  return send(res, 200, JSON.stringify({ status: "healthy", ... }));
}
```

**En Terraform:** `health_check_path = "/health/"` — sin `BASE_URL_PATH` prefijo.

---

## 4. Subpath (`BASE_URL_PATH`) — El problema más común

Cuando la app corre bajo un subpath del ALB (ej: `/review-perfiles`), hay que resolver dos cosas:

### 4.1 Server-side: Strip del prefijo
El ALB reenvía el path completo (`/review-perfiles/css/styles.css`). El server debe stripearlo antes del routing:

```javascript
const BASE_URL_PATH = process.env.BASE_URL_PATH || "";

function stripBasePath(pathname) {
  if (BASE_URL_PATH && pathname.startsWith(BASE_URL_PATH)) {
    return pathname.slice(BASE_URL_PATH.length) || "/";
  }
  return pathname;
}
```

### 4.2 Client-side: Assets relativos y API calls
Los assets (`css/styles.css`, `js/app.js`, imágenes) se cargan con rutas relativas. Sin intervención, el browser pide `/css/styles.css` en vez de `/review-perfiles/css/styles.css`.

**Solución: Inyectar `<base href>` en el HTML dinámicamente:**
```javascript
function injectBaseHref(html) {
  if (!BASE_URL_PATH) return html;
  const baseTag = `<base href="${BASE_URL_PATH}/" />`;
  const metaTag = `<meta name="base-url-path" content="${BASE_URL_PATH}" />`;
  return html.replace('<head>', `<head>\n  ${baseTag}\n  ${metaTag}`);
}
```

**En el JS del frontend, leer el meta tag para las llamadas API:**
```javascript
const baseUrlMeta = document.querySelector('meta[name="base-url-path"]');
const API_BASE = baseUrlMeta ? baseUrlMeta.getAttribute("content") : "";

// Todas las llamadas fetch usan API_BASE:
fetch(`${API_BASE}/api/comments?email=...`)
```

**Sin esto:** La página se ve sin estilos (CSS no carga) y la API no funciona.

---

## 5. ECR Repository — No crear si ya existe

El pipeline de Embryo (job `dockerize`) crea el repositorio ECR automáticamente la primera vez que sube una imagen. Si Terraform también intenta crearlo, falla con:

```
RepositoryAlreadyExistsException: The repository with name 'pae_ds/front-review-perfiles' already exists
```

**Fix en `terraform/env/dev.tfvars`:**
```hcl
create_ecr_repository        = false
existing_ecr_repository_name = "pae_ds/mi-app"
```

**Regla:** Si el pipeline de dockerize corre antes que terraform_apply (que es lo normal), siempre usar `create_ecr_repository = false`.

---

## 6. Image tag — No hardcodear

El `data "external" "git_commit_sha"` en `main.tf` resuelve automáticamente el SHA del commit actual. El pipeline de dockerize sube la imagen con ese mismo SHA como tag.

**NO hacer:**
```hcl
image_tag = "latest"  # ❌ ECS no encuentra la imagen
```

**Hacer:** No definir `image_tag` en tfvars. Dejar que el data source lo resuelva:
```hcl
# image_tag no definido → data source calcula SHA automáticamente
```

Si el data source falla (no hay git en el runner), el fallback consulta el último tag en ECR.

---

## 7. Terraform "Saved plan is stale"

Ocurre cuando el state cambia entre `terraform_plan` y `terraform_apply` (ej: se importó un recurso en el `before_script`).

**Fix:** Re-ejecutar el pipeline completo. El nuevo plan se genera contra el state actualizado.

No requiere cambios de código — solo trigger un nuevo pipeline (retry o commit vacío):
```bash
git commit --allow-empty -m "ci: trigger pipeline"
git push gitlab develop
```

---

## 8. Dockerfile — Template Node.js para Embryo

```dockerfile
FROM node:20-alpine AS production
WORKDIR /app

# curl para health checks del ALB
RUN apk add --no-cache curl

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; fi

COPY . .

# Usuario no-root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser

ENV NODE_ENV=production
ENV PORT=8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health/ || exit 1

EXPOSE 8000
CMD ["node", "server.js"]
```

---

## 9. `.gitlab-ci.yml` — Variables clave

```yaml
variables:
  PROJECT_STACK: "react"          # Usa templates de Node.js
  APP_PORT: "8000"                # Contrato
  DEPLOY_CONTAINER: "true"        # Push a ECR
  DEPLOY_ENABLED: "true"          # Habilita deploy
  IAC_ENABLED: "true"             # Habilita Terraform
  ACCOUNT_ID_DEV: "908157785645"  # Cuenta AWS sandbox
  ECS_CLUSTER_NAME: "DataScienceCl"
```

**Nota:** `PROJECT_STACK: "react"` funciona para cualquier app Node.js (no solo React). El pipeline usa los templates de build/dockerize de Node.

---

## 10. Orden de ejecución del primer deploy

1. Push a `develop` → pipeline se dispara
2. `validate` → verifica que exista `package.json` ✅
3. `dockerize` → construye imagen Docker, la sube a ECR con tag = commit SHA
4. `terraform_plan` → genera plan de infra
5. `terraform_apply` → **ejecutar manualmente** la primera vez
6. ECS levanta el servicio → health check pasa → TG healthy
7. Verificar: `https://ds.pan-energy.link/<subpath>/health/`

**Si `terraform_apply` falla con "stale plan":** re-ejecutar el pipeline.

---

## 11. Checklist pre-push (nueva app)

- [ ] `package.json` existe con `scripts.start` y `engines.node`
- [ ] Server escucha en puerto 8000 (`process.env.PORT || 8000`)
- [ ] Health endpoint: `GET /health/` → 200
- [ ] `BASE_URL_PATH` strip implementado en el server
- [ ] `<base href>` inyectado en HTML para assets bajo subpath
- [ ] API calls en JS usan `API_BASE` prefix
- [ ] Dockerfile: `EXPOSE 8000`, `HEALTHCHECK`, `curl` instalado, usuario no-root
- [ ] `terraform/env/dev.tfvars`: `container_port = 8000`, `health_check_path = "/health/"`
- [ ] `terraform/env/dev.tfvars`: `create_ecr_repository = false` (si dockerize corre primero)
- [ ] `terraform/env/dev.tfvars`: NO definir `image_tag` (dejar que se resuelva solo)
- [ ] `.gitlab-ci.yml`: `ACCOUNT_ID_DEV` configurado
- [ ] `.gitignore`: excluir templates, zips, node_modules, .terraform

---

## 12. Verificación post-deploy

```bash
# Health (directo al contenedor via ALB)
curl https://ds.pan-energy.link/<subpath>/health/

# Página principal (con estilos)
curl -s -o /dev/null -w "%{http_code}" https://ds.pan-energy.link/<subpath>/

# Assets estáticos
curl -s -o /dev/null -w "%{http_code}" https://ds.pan-energy.link/<subpath>/css/styles.css
curl -s -o /dev/null -w "%{http_code}" https://ds.pan-energy.link/<subpath>/js/app.js
```

Si la página se ve sin estilos después del deploy: **hard refresh** (`Cmd+Shift+R`).

---

**Última actualización:** Mayo 2026 — Deploy de front-review-perfiles
