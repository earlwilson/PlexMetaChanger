# Plex Meta Changer

A small web app for editing Plex media metadata (release / added dates, labels) with
optional Sonarr and Radarr integration. It consists of a Vue 3 (Vite) client and a
FastAPI (Python) server. In production both are served from a single container: the
server exposes the API under `/api` and serves the built client for everything else.

## Running with Docker

The image builds the client and runs the server, serving the UI and API together on
port `3001`.

### Option A — Docker Compose (recommended)

```bash
docker compose up -d --build
```

Then open http://localhost:3001 and complete the setup on the **Settings** page
(Plex URL + token, and optionally Sonarr/Radarr).

Configuration is persisted to `./data/config.json` on the host (mounted at `/config`
inside the container), so it survives rebuilds.

### Option B — Plain Docker

```bash
# Build the image
docker build -t plex-meta-changer .

# Run it, persisting config to a host directory
docker run -d \
  --name plex-meta-changer \
  -p 3001:3001 \
  -v "$(pwd)/data:/config" \
  plex-meta-changer
```

### Configuration

On first run there is no configuration. Open the app and use the **Settings** page to
enter your connection details. They are validated against the live services and then
written to the mounted config file.

| Variable      | Default                | Description                                        |
| ------------- | ---------------------- | -------------------------------------------------- |
| `PORT`        | `3001`                 | Port the server listens on.                        |
| `CONFIG_PATH` | `/config/config.json`  | Where credentials are read from / written to.      |
| `STATIC_DIR`  | `/app/static`          | Location of the built client served by the server. |
| `RELOAD`      | `false`                | Enable uvicorn auto-reload (development only).      |

> **Note:** Keep your `config.json` (Plex token, Sonarr/Radarr API keys) private. It is
> excluded from the image via `.dockerignore` and stored in the mounted volume instead.

## Local development (without Docker)

Requires Python 3.12+, Node 22+, and [pnpm](https://pnpm.io/).

```bash
# Install client dependencies
pnpm install

# Install server dependencies
pip install -r server/requirements.txt

# Run the API (with auto-reload) and the Vite dev server together
pnpm run dev:all
```

The client dev server (Vite) proxies `/api` requests to the server on port `3001`.

## Useful commands

```bash
pnpm run dev          # client dev server only
pnpm run dev:server   # API server only (auto-reload)
pnpm run build        # build the client to client/dist
pnpm run test         # run client tests
```
