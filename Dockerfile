FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# All optional. Expo bakes these into the JS bundle at build time; empty = offline demo mode.
ARG EXPO_PUBLIC_SPEECH_API_URL=""
ARG EXPO_PUBLIC_SPEECH_API_KEY=""
ARG EXPO_PUBLIC_ENABLE_BLUETOOTH_TRIGGER="false"
ARG EXPO_PUBLIC_ENABLE_ANDROID_SHARE_INTAKE="false"

# Same layout as the GitHub Pages deploy: landing page at /, app at /app/.
RUN EXPO_BASE_URL=/app npx expo export --platform web --output-dir dist/app \
  && cp -r web/landing/. dist/ \
  && cp assets/brand/logo-alpha.png assets/brand/logo-mark-alpha.png assets/brand/logo-mark.png dist/

FROM nginx:alpine
# absolute_redirect off keeps the /app -> /app/ redirect on the published port.
RUN printf 'server {\n  listen 80;\n  root /usr/share/nginx/html;\n  absolute_redirect off;\n}\n' \
  > /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
