FROM node:24-alpine AS builder
WORKDIR /game
RUN apk add --no-cache git \
 && npm install --prefix /opt/toolchain --no-audit --no-fund npm@11.17.0
ENV PATH="/opt/toolchain/node_modules/.bin:${PATH}"
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Prefer the verified host checkout. Fresh clones fetch only the recorded SHA.
RUN npm run sdk:sync && npm test && npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /game/dist/ /srv/restlicht/
EXPOSE 8080
HEALTHCHECK --interval=25s --timeout=3s --start-period=2s CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
