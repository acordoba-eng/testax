---
inclusion: auto
description: Reglas no negociables para deploys AWS (puertos, health checks, Docker, Terraform, ECS, Cognito)
---

# AWS Mode - Reglas No Negociables

Este proyecto es un deploy AWS (ECS Fargate + ALB + GitLab CI/CD).
Aplicar estas reglas en toda interacción.

## Señales de activación (todas presentes)
- `.gitlab-ci.yml` existe
- Node.js runtime (`server.js`)
- Target: AWS (ALB/ECS/TG/CloudWatch)

## Reglas de infraestructura
1. NO crear infra/pipeline desde cero; extender el template existente.
2. Preservar contratos existentes: `.gitlab-ci.yml`, `.gitlab/`, `Dockerfile`.
3. Puerto `8000` consistente en runtime, Docker y CI/CD.
4. `BASE_URL_PATH` debe funcionar end-to-end sin romper rutas internas ni assets estáticos.
5. Mixed content prohibido en sitios HTTPS.

## Contrato de salud (health)
- `GET /health/` → 200
- `GET /health` → 200 (sin redirect)
- Recomendado: `/health/live`, `/health/ready`
- El health check del ALB va directo al contenedor, NO incluir `BASE_URL_PATH` en `health_check_path`.
- `health_check_path = "/health/"` en configuración de Target Group.

## ECS runtime en producción
- `ENVIRONMENT=production` en task definition.
- Health endpoints servidos por el mismo proceso que maneja las rutas de la app.

## Docker
- Imagen runtime debe contener `curl`.
- `HEALTHCHECK ... curl -f http://localhost:8000/health/ || exit 1`
- Exponer/escuchar en puerto `8000`.

## Cognito / ALB auth
- Si la app es privada detrás de ALB, `authenticate-cognito` ANTES de `forward` en la regla de subpath.
- Variables requeridas: `COGNITO_USER_POOL_ARN`, `COGNITO_USER_POOL_CLIENT_ID`, `COGNITO_USER_POOL_DOMAIN`.

## GitLab CI/CD
- El pipeline construye la imagen Docker, la sube a ECR, y despliega en ECS.
- No hacer push sin aprobación explícita del usuario.
