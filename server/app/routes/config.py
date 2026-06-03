from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.config.schema import AppConfig, SonarrConfig, RadarrConfig
from app.config.service import config_service
from app.plex.client import PlexClient
from app.arr.client import RadarrClient as RadarrAPIClient, SonarrClient as SonarrAPIClient

router = APIRouter(prefix="/api/config")


class ConfigUpdateRequest(BaseModel):
    plexUrl: str | None = None
    plexToken: str | None = None
    sonarr: SonarrConfig | None = None
    radarr: RadarrConfig | None = None


def _mask_key(key: str) -> str:
    return "****" + key[-4:] if len(key) >= 4 else "****"


@router.get("")
def get_config():
    config = config_service.get_config()
    if not config:
        return {"configured": False}
    response: dict = {
        "configured": True,
        "plexUrl": config.plexUrl,
        "plexToken": _mask_key(config.plexToken),
    }
    if config.sonarr:
        response["sonarr"] = {
            "url": config.sonarr.url,
            "apiKey": config.sonarr.apiKey,
        }
    if config.radarr:
        response["radarr"] = {
            "url": config.radarr.url,
            "apiKey": config.radarr.apiKey,
        }
    return response


@router.put("")
def update_config(body: ConfigUpdateRequest):
    existing = config_service.get_config()

    # Merge with existing config — only update fields that were explicitly sent
    fields_set = body.model_fields_set
    plex_url = body.plexUrl if "plexUrl" in fields_set else (existing.plexUrl if existing else None)
    plex_token = body.plexToken if "plexToken" in fields_set else (existing.plexToken if existing else None)

    if not plex_url or not plex_token:
        return JSONResponse(
            status_code=400,
            content={"error": "Plex URL and token are required."},
        )

    # Test Plex connection if credentials changed
    if "plexUrl" in fields_set or "plexToken" in fields_set:
        client = PlexClient(plex_url, plex_token)
        if not client.test_connection():
            return JSONResponse(
                status_code=400,
                content={"error": "Failed to connect to Plex server. Check URL and token."},
            )

    # Handle sonarr: sent → update/remove, not sent → keep existing
    if "sonarr" in fields_set:
        sonarr = body.sonarr
        if sonarr:
            sc = SonarrAPIClient(sonarr.url, sonarr.apiKey)
            if not sc.test_connection():
                return JSONResponse(
                    status_code=400,
                    content={"error": "Failed to connect to Sonarr. Check URL and API key."},
                )
    else:
        sonarr = existing.sonarr if existing else None

    # Handle radarr: sent → update/remove, not sent → keep existing
    if "radarr" in fields_set:
        radarr = body.radarr
        if radarr:
            rc = RadarrAPIClient(radarr.url, radarr.apiKey)
            if not rc.test_connection():
                return JSONResponse(
                    status_code=400,
                    content={"error": "Failed to connect to Radarr. Check URL and API key."},
                )
    else:
        radarr = existing.radarr if existing else None

    merged = AppConfig(
        plexUrl=plex_url,
        plexToken=plex_token,
        sonarr=sonarr,
        radarr=radarr,
    )
    config_service.save_config(merged)
    return {"configured": True}
