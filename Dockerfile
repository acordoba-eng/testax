# syntax=docker/dockerfile:1.7
# ═══════════════════════════════════════════════════════════════════════════════
# front-review-perfiles — Node.js server (Sprint Review + API comentarios)
# Puerto: 8000 (contrato ALB)
# ═══════════════════════════════════════════════════════════════════════════════

FROM node:20-alpine AS production

WORKDIR /app

# Instalar curl para health checks del ALB
RUN apk add --no-cache curl

# Copiar archivos de la app
COPY server.js index.html guia.html comments.csv WellLogHubLogo.svg ./
COPY js/ ./js/
COPY css/ ./css/
COPY mapeo/ ./mapeo/
COPY *.png ./

# Usuario no-root
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser

# Variables de entorno
ENV NODE_ENV=production
ENV PORT=8000

# Health check en puerto 8000 (contrato ALB — sin BASE_URL_PATH)
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health/ || exit 1

EXPOSE 8000

CMD ["node", "server.js"]
