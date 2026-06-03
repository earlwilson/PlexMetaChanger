from fastapi import APIRouter, Depends, Query

from app.config.schema import AppConfig
from app.middleware.config_guard import require_config
from app.plex.client import get_plex_client

router = APIRouter(prefix="/api/libraries", dependencies=[Depends(require_config)])


@router.get("")
def get_libraries(config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)
    libraries = client.get_libraries()
    return {"libraries": [lib.model_dump() for lib in libraries]}


@router.get("/{section_id}/items")
def get_library_items(
    section_id: str,
    start: int = Query(0),
    size: int = Query(25),
    sort: str | None = Query(None),
    search: str | None = Query(None),
    config: AppConfig = Depends(require_config),
):
    client = get_plex_client(config)
    result = client.get_library_items(section_id, start=start, size=size, sort=sort, search=search)
    return result.model_dump()
