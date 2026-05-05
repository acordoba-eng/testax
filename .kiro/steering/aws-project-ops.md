---
inclusion: manual
description: Datos operativos de infraestructura AWS de este proyecto — usar para debugging, despliegue y observabilidad
---

# Datos Operativos AWS — front-review-perfiles

Este archivo contiene los datos específicos de infraestructura de este proyecto.
Usar como referencia cuando se necesite debuggear, desplegar o consultar logs.

## Infraestructura AWS

- **Cluster ECS**: `DataScienceCl`
- **Servicio ECS**: `front-review-perfiles`
- **Región ECS**: `sa-east-1`
- **Account ID**: `908157785645`
- **ALB**: `ds.pan-energy.link`
- **Subpath**: `/review-perfiles`
- **URL completa**: `https://ds.pan-energy.link/review-perfiles/`

## CloudWatch Logs

- **Log Group**: `ecs/cluster/front-review-perfiles-cluster/service/front-review-perfiles`
- **Región**: `sa-east-1`

## Credenciales

- **Perfil AWS CLI**: `pan-energy-sso`
- **Refrescar credenciales**: `aws-refresh`

## Comandos útiles

### Force new deployment
```bash
aws ecs update-service --cluster DataScienceCl --service front-review-perfiles --force-new-deployment --profile pan-energy-sso --region sa-east-1
```

### Ver logs de error recientes
```bash
aws logs filter-log-events \
  --log-group-name "ecs/cluster/front-review-perfiles-cluster/service/front-review-perfiles" \
  --filter-pattern "ERROR" \
  --start-time $(date -v-1H +%s000) \
  --limit 20 \
  --profile pan-energy-sso \
  --region sa-east-1
```

### Ver estado del servicio ECS
```bash
aws ecs describe-services \
  --cluster DataScienceCl \
  --services front-review-perfiles \
  --profile pan-energy-sso \
  --region sa-east-1
```

## Cuándo redesplegar manualmente

El pipeline de CI/CD se encarga de construir la imagen Docker y desplegar automáticamente en cada push.

### Cambios que SÍ necesitan redespliegue manual
- **Dockerfile**: La imagen se reconstruye en el pipeline, pero ECS sigue corriendo la task anterior.
- **Variables de entorno**: La task definition cambia pero la task corriendo no se reemplaza sola.

Comando para forzar redespliegue:
```bash
aws ecs update-service --cluster DataScienceCl --service front-review-perfiles --force-new-deployment --profile pan-energy-sso --region sa-east-1
```
