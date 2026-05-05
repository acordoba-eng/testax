---
inclusion: auto
description: Gates de aceptación pre-push, contrato de output obligatorio, orden de troubleshooting
---

# Acceptance Gates y Output Contract

## Gates antes de `ready-to-push`
Todos deben pasar:
1. Health endpoints retornan status esperado.
2. Subpath funciona (`/review-perfiles`, `/review-perfiles/health/`, assets estáticos).
3. Sin mixed content.
4. ALB rule + TG + ECS coherentes y estables.
5. Logs muestran startup exitoso y salud sostenida.
6. Lint/test/build pasan según template del proyecto.

## Contrato de output obligatorio
Antes de cualquier push, responder con:
1. `status`: `ready-to-push` o `blocked`
2. `summary`: agrupado por app/docker/ci
3. `files_changed`: lista de archivos modificados
4. `evidence`: comandos + resultados clave
5. `risks`: riesgos pendientes y mitigación
6. Pregunta explícita: "¿Autorizás el push?"

## Troubleshooting AWS (orden determinístico)
Diagnosticar en este orden y capturar evidencia:
1. ALB rules (path → target group)
2. TG health
3. ECS service events/estabilidad
4. Task definition (env, cpu/memory, port mappings)
5. CloudWatch startup/health logs
6. UI validación bajo subpath (incluyendo assets estáticos y mixed-content)

Escalar como incidente si persiste:
- TG unhealthy/churn
- Health checks fallando (4xx/5xx)
- Mixed content bloqueando JS/CSS
- Routing apuntando a servicio incorrecto
- App privada expuesta sin ALB auth
