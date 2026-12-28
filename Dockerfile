# Stage 1: Build React + Vite frontend
FROM node:22-alpine AS frontend-build
WORKDIR /app/Web/frontend
COPY Web/frontend/package*.json ./
RUN npm ci
COPY Web/frontend/ ./
RUN npm run build

# Stage 2: Production backend + static frontend
FROM node:22-alpine
RUN apk add --no-cache tzdata postgresql-client
ENV TZ=Asia/Ho_Chi_Minh
WORKDIR /app/Web/backend
ENV NODE_ENV=production
COPY Web/backend/package*.json ./
RUN npm ci --omit=dev
COPY Web/backend/ ./
COPY --from=frontend-build /app/Web/frontend/dist /app/Web/frontend/dist
EXPOSE 608
CMD ["node", "server.js"]
