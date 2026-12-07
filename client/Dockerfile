# Stage 1: Build React + Vite production bundle
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Stage 2: Serve static SPA + API reverse proxy via Nginx
FROM nginx:1.27-alpine AS runtime

ENV AUTH_SERVICE_URL=http://auth-service:5001 \
    CATALOG_SERVICE_URL=http://catalog-service:5002 \
    CART_SERVICE_URL=http://cart-service:5003 \
    ORDER_SERVICE_URL=http://order-service:5004 \
    PAYMENT_SERVICE_URL=http://payment-service:5005

COPY nginx/15-dns-resolver.envsh /docker-entrypoint.d/15-dns-resolver.envsh
RUN chmod +x /docker-entrypoint.d/15-dns-resolver.envsh

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
