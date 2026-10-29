# Etapa 1: build estático de la SPA (Next.js con output: "export")
FROM node:24-slim AS builder

WORKDIR /app

# Copiar manifiestos de dependencias
COPY package.json package-lock.json ./

# Instalar dependencias con exactitud
RUN npm ci

# Copiar código fuente (lo excluido por .dockerignore no entra)
COPY . .

# Las variables NEXT_PUBLIC_* se inlinean en build; no existen en runtime.
# NEXT_PUBLIC_API_URL vacía = mismo origen (el nginx del contenedor proxy-a /api).
ARG NEXT_PUBLIC_API_URL=
ARG NEXT_PUBLIC_USE_MOCK_API=false
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID
ARG NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID

# Fallar si falta la configuración mínima de Firebase
RUN test -n "$NEXT_PUBLIC_FIREBASE_API_KEY" || { echo "Falta --build-arg NEXT_PUBLIC_FIREBASE_API_KEY"; exit 1; }
RUN test -n "$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN" || { echo "Falta --build-arg NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"; exit 1; }
RUN test -n "$NEXT_PUBLIC_FIREBASE_PROJECT_ID" || { echo "Falta --build-arg NEXT_PUBLIC_FIREBASE_PROJECT_ID"; exit 1; }
RUN test -n "$NEXT_PUBLIC_FIREBASE_APP_ID" || { echo "Falta --build-arg NEXT_PUBLIC_FIREBASE_APP_ID"; exit 1; }

# Compilar la SPA (genera archivos estáticos en /app/out)
RUN npm run build

# Etapa 2: servidor Nginx
FROM nginx:1-alpine-slim

# Copiar configuración de Nginx: estáticos + proxy /api al backend
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf

# Vaciar el contenido por defecto de la imagen (index.html y 50x.html de Nginx)
RUN rm -rf /usr/share/nginx/html/*

# Copiar artefactos compilados de la etapa builder
COPY --from=builder /app/out /usr/share/nginx/html/

# Puerto interno; en despliegue se publica como 127.0.0.1:8080:80 (ver compose.yaml)
EXPOSE 80
