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
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
