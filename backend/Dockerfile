FROM node:22-alpine AS base

WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm ci

COPY backend/tsconfig.json ./
COPY backend/src ./src
COPY shared /app/shared

RUN npm run build

ENV NODE_ENV=production

FROM base AS backend
EXPOSE 4000
CMD ["node", "dist/server.js"]

FROM node:22-alpine AS worker

WORKDIR /app

COPY shared /app/shared
COPY scripts/package*.json /app/scripts/
RUN cd /app/scripts && npm ci --omit=dev

COPY scripts/*.js /app/scripts/

WORKDIR /app/scripts
ENV NODE_ENV=production

CMD ["node", "expiry-worker.js"]