---
inclusion: auto
description: Flujo de trabajo del agente - autodiscovery, política de push, condiciones de parada
---

# Agent Workflow - Flujo de Trabajo Estándar

## Flujo estándar (AWS Mode)
1. Autodiscovery desde AWS CLI antes de pedir IDs al usuario.
2. Si hay ambigüedad (múltiples ALB/TG/Service plausibles), PARAR y pedir confirmación explícita.
3. Implementar cambios mínimos end-to-end en branch fresco desde `origin/main` cuando se pida trabajo en branch.
4. Correr checks/tests locales y recopilar evidencia de deploy/runtime.
5. Parar en estado `ready-to-push` y pedir autorización explícita de push.

## Variables esperadas
Si no son inferibles del repo/cloud, pedir explícitamente:
- `AWS_REGION` (actual: `sa-east-1`)
- `BASE_URL_PATH` (actual: `/review-perfiles`)
- `DEPLOY_ENV`
- Para apps privadas con ALB auth: `COGNITO_USER_POOL_ARN`, `COGNITO_USER_POOL_CLIENT_ID`, `COGNITO_USER_POOL_DOMAIN`

## Condiciones de parada
Pausar y preguntar al usuario cuando:
1. Ambigüedad de recursos no resoluble de forma segura.
2. Credenciales/acceso críticos faltantes.
3. Cambio solicitado implica cambios destructivos de infra no pedidos explícitamente.
4. Se necesita push pero falta aprobación del usuario.

## Política de push (estricta)
- NO push sin aprobación explícita del usuario.
- NO push para cambios mínimos sin aprobación explícita.
- NO encadenar pushes mientras pipeline/deploy está corriendo, salvo incidente crítico + aprobación explícita.
