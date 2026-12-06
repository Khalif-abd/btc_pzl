# ── Сборка статического экспорта Next (output: 'export') ──
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Telegram-токен опционален и встраивается в клиентский JS на этапе сборки.
# Не задан — уведомления просто выключены (см. предупреждение в README, раздел «Деплой»).
ARG NEXT_PUBLIC_TELEGRAM_BOT_TOKEN=""
ARG NEXT_PUBLIC_TELEGRAM_CHAT_ID=""
ENV NEXT_PUBLIC_TELEGRAM_BOT_TOKEN=$NEXT_PUBLIC_TELEGRAM_BOT_TOKEN
ENV NEXT_PUBLIC_TELEGRAM_CHAT_ID=$NEXT_PUBLIC_TELEGRAM_CHAT_ID

RUN npm run build

# ── Отдача через Caddy с автоматическим HTTPS ──
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/out /srv
EXPOSE 80 443
