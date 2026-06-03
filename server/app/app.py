import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.middleware.error_handler import register_exception_handlers
from app.routes.config import router as config_router
from app.routes.libraries import router as libraries_router
from app.routes.items import router as items_router
from app.routes.labels import router as labels_router
from app.routes.download_date import router as download_date_router


def create_app() -> FastAPI:
    app = FastAPI()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    app.include_router(config_router)
    app.include_router(libraries_router)
    app.include_router(items_router)
    app.include_router(labels_router)
    app.include_router(download_date_router)

    _mount_static(app)

    return app


def _mount_static(app: FastAPI) -> None:
    """Serve the built client SPA, if present.

    In production (e.g. the Docker image) the compiled client lives next to the
    server code. During local development the client is served separately by
    Vite, so this is skipped when the directory is missing.
    """
    static_dir = Path(
        os.environ.get(
            "STATIC_DIR",
            Path(__file__).resolve().parent.parent / "static",
        )
    ).resolve()

    if not static_dir.is_dir():
        return

    assets_dir = static_dir / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    index_file = static_dir / "index.html"

    @app.get("/{full_path:path}")
    def spa_fallback(full_path: str):
        # API routes are registered above; anything unmatched under /api is a
        # genuine 404 rather than the SPA shell.
        if full_path.startswith("api"):
            return JSONResponse(status_code=404, content={"error": "not_found"})

        # Serve real files at the static root (favicon.svg, icons.svg, etc.),
        # guarding against path traversal.
        candidate = (static_dir / full_path).resolve()
        if full_path and candidate.is_file() and static_dir in candidate.parents:
            return FileResponse(candidate)

        # Fall back to the SPA shell for client-side (history mode) routes.
        return FileResponse(index_file)
