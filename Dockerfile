FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY migrations ./migrations
COPY scripts ./scripts
COPY src ./src
COPY tsconfig.json ./
COPY sample-documents ./sample-documents
COPY docs ./docs
RUN npm install tsx --no-save
RUN mkdir -p uploads
EXPOSE 3000 3001
CMD ["sh", "-c", "node dist/index.js"]