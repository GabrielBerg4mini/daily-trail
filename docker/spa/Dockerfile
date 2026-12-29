# Production build of the Angular app served by nginx (profile `prod-like`).
# Build context: ./frontend. The nginx config is mounted by docker-compose.yml, not copied.
FROM node:22.24.0-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

FROM nginx:1.30.9-alpine
COPY --from=build /app/dist/trilha-diaria/browser /usr/share/nginx/html
# Where the start-up templates of the nginx image write the security headers (see docker-compose.yml:
# the template, API_ORIGIN and the validation script are mounted/passed there, not baked in).
RUN mkdir -p /etc/nginx/snippets
