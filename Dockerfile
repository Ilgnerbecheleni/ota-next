# -------- Deps --------
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package*.json prisma/ ./
RUN npm ci
RUN npx prisma generate

# -------- Build --------
FROM node:20-alpine AS builder
WORKDIR /app
COPY . .
COPY --from=deps /app/node_modules ./node_modules
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# -------- Runner --------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

# Usuário não-root
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Copia artefatos necessários
COPY --from=builder /app/.next ./.next
COPY --from=deps    /app/node_modules ./node_modules
COPY package*.json ./
COPY prisma ./prisma
COPY public ./public

# Diretórios persistentes
RUN mkdir -p /app/uploads /app/data && chown -R nextjs:nodejs /app

EXPOSE 3000
USER nextjs

# Migra banco e inicia
CMD sh -c "npx prisma migrate deploy && node node_modules/.bin/next start -p $PORT"
