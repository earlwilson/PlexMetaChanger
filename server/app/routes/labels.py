import logging

from fastapi import APIRouter, Depends

from app.config.schema import AppConfig
from app.middleware.config_guard import require_config
from app.plex.client import get_plex_client
from app.plex.models import LabelProcessRequest

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/labels", dependencies=[Depends(require_config)])


@router.post("/process")
def process_labels(body: LabelProcessRequest, config: AppConfig = Depends(require_config)):
    client = get_plex_client(config)

    processed = 0
    failed = 0
    errors: list[str] = []

    for section_id in body.sectionIds:
        try:
            items = client.search_by_label(section_id, body.labelName)

            for item in items:
                try:
                    added_at = body.dateValue if body.dateField == "addedAt" else None
                    originally_available_at = (
                        body.dateValue if body.dateField == "originallyAvailableAt" else None
                    )

                    client.update_dates(
                        item.ratingKey,
                        added_at=added_at if isinstance(added_at, int) else None,
                        originally_available_at=originally_available_at if isinstance(originally_available_at, str) else None,
                    )

                    # For shows, cascade to all episodes
                    if item.type == "show":
                        seasons = client.get_children(item.ratingKey)
                        for season in seasons:
                            episodes = client.get_children(season.ratingKey)
                            for episode in episodes:
                                client.update_dates(
                                    episode.ratingKey,
                                    added_at=added_at if isinstance(added_at, int) else None,
                                    originally_available_at=originally_available_at if isinstance(originally_available_at, str) else None,
                                )

                    if body.removeLabel:
                        client.remove_label(item.ratingKey, body.labelName)

                    processed += 1
                except Exception as e:
                    failed += 1
                    errors.append(f"{item.title}: {e}")
                    logger.error("Label processing failed for %s: %s", item.title, e)
        except Exception as e:
            errors.append(f"Section {section_id}: {e}")
            logger.error("Label processing failed for section %s: %s", section_id, e)

    return {"processed": processed, "failed": failed, "errors": errors}
