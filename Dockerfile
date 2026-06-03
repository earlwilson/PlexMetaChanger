# syntax=docker/dockerfile:1

# ---------- Stage 1: build the Vue client ----------
FROM node:22-alpine AS client-build

WORKDIR /app

# Enable pnpm via corepack
RUN corepack enable

# Install dependencies first (cached unless manifests change)
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY client/package.json ./client/package.json
RUN pnpm install --frozen-lockfile

# Build the client -> client/dist
COPY client ./client
RUN pnpm --filter client run build


# ---------- Stage 2: Python runtime serving API + SPA ----------
FROM python:3.12-slim AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=3001 \
    CONFIG_PATH=/config/config.json \
    STATIC_DIR=/app/static

WORKDIR /app

# Install server dependencies
COPY server/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy server source
COPY server/ ./

# Copy the built client into the location the server serves from
COPY --from=client-build /app/client/dist ./static

# Persist configuration outside the image
VOLUME ["/config"]

EXPOSE 3001

CMD ["python", "main.py"]
