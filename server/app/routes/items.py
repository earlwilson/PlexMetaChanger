import logging

from fastapi import APIRouter, Depends

from app.config.schema import AppConfig
from app.middleware.config_guard import require_config
from app.plex.client import PlexClient, get_plex_client
from app.plex.models import DateUpdateRequest, BatchUpdateRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/items", dependencies=[Depends(require_config)])


@router.get("/{rating_key}/children")
def get_children(rating_key: str, config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)
    children = client.get_children(rating_key)
    return {"children": [c.model_dump() for c in children]}


@router.get("/{rating_key}")
def get_item(rating_key: str, config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)
    item = client.get_metadata_item(rating_key)
    return item.model_dump()


@router.put("/batch")
def batch_update(body: BatchUpdateRequest, config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)

    success: list[str] = []
    failed: list[dict] = []

    for rating_key in body.ratingKeys:
        try:
            client.update_dates(
                rating_key,
                added_at=body.addedAt,
                originally_available_at=body.originallyAvailableAt,
            )

            if body.cascadeToEpisodes:
                _cascade_update(client, rating_key, body.addedAt, body.originallyAvailableAt)

            success.append(rating_key)
        except Exception as e:
            logger.error("batch_update failed for ratingKey=%s: %s", rating_key, e)
            failed.append({"ratingKey": rating_key, "error": str(e)})

    return {"success": success, "failed": failed}


@router.put("/{rating_key}")
def update_item(rating_key: str, body: DateUpdateRequest, config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)
    client.update_dates(
        rating_key,
        added_at=body.addedAt,
        originally_available_at=body.originallyAvailableAt,
    )
    return {"success": True}


def _cascade_update(
    client: PlexClient,
    rating_key: str,
    added_at: int | None,
    originally_available_at: str | None,
) -> None:
    children = client.get_children(rating_key)
    for child in children:
        if child.type == "season":
            episodes = client.get_children(child.ratingKey)
            for episode in episodes:
                client.update_dates(
                    episode.ratingKey,
                    added_at=added_at,
                    originally_available_at=originally_available_at,
                )
        else:
            client.update_dates(
                child.ratingKey,
                added_at=added_at,
                originally_available_at=originally_available_at,
            )
