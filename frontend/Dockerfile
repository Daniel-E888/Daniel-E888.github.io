# Build stage: Node, only exists to produce a production build.
FROM node:22-alpine AS build
WORKDIR /src

# Copy just the manifest first so `npm ci` is cached as long as dependencies
# themselves don't change (faster rebuilds).
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime stage: nginx serving the static build, no Node involved at all.
FROM nginx:alpine AS final
COPY --from=build /src/dist /usr/share/nginx/html

# The official nginx image auto-substitutes ${VARS} in *.template files under
# /etc/nginx/templates/ into /etc/nginx/conf.d/ at container startup, using
# whatever environment variables are set at `docker run` time. This is how
# BACKEND_ORIGIN differs between Docker Compose and Azure Container Apps
# without needing two separate images.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_ORIGIN=backend:8080
ENV BACKEND_SCHEME=http

EXPOSE 80
