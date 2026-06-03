import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.config.schema import AppConfig
from app.middleware.config_guard import require_config
from app.plex.client import get_plex_client
from app.arr.client import RadarrClient, SonarrClient

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/items", dependencies=[Depends(require_config)])


def _extract_guid(item, provider: str) -> str | None:
    for guid in getattr(item, "guids", []):
        guid_id = getattr(guid, "id", "")
        if guid_id.startswith(f"{provider}://"):
            return guid_id.split("://", 1)[1]
    return None


def _iso_to_unix(iso_date: str) -> int:
    dt = datetime.fromisoformat(iso_date.replace("Z", "+00:00"))
    return int(dt.timestamp())


@router.get("/{rating_key}/download-date")
def get_download_date(rating_key: str, config: AppConfig = Depends(require_config)):
    plex = get_plex_client(config)
    plex_item = plex.server.fetchItem(int(rating_key))

    item_type = plex_item.type
    logger.info(
        "download-date ratingKey=%s title=%s type=%s",
        rating_key, plex_item.title, item_type,
    )

    if item_type == "episode":
        return _handle_episode(plex, plex_item, config)
    elif item_type == "season":
        plex_item = plex.server.fetchItem(plex_item.parentRatingKey)
        item_type = "show"

    if item_type == "movie":
        return _handle_movie(plex_item, config)
    elif item_type == "show":
        return _handle_show(plex_item, config)

    return {"found": False, "error": f"Unsupported item type: {item_type}"}


def _handle_movie(plex_item, config: AppConfig):
    if not config.radarr:
        return {"found": False, "error": "Radarr is not configured"}

    tmdb_id = _extract_guid(plex_item, "tmdb")
    logger.info("download-date movie tmdb_id=%s title=%s", tmdb_id, plex_item.title)
    if not tmdb_id:
        return {"found": False, "error": "No TMDb ID found for this item"}

    radarr = RadarrClient(config.radarr.url, config.radarr.apiKey)
    movie_id = radarr.lookup_movie_by_tmdb(tmdb_id)
    logger.info("download-date movie radarr_movie_id=%s for tmdb_id=%s", movie_id, tmdb_id)
    if not movie_id:
        return {"found": False, "error": "Movie not found in Radarr"}

    earliest = radarr.get_earliest_grab_date(movie_id)
    if not earliest:
        return {"found": False, "error": "No download history found in Radarr"}

    timestamp = _iso_to_unix(earliest)
    logger.info(
        "download-date movie result date=%s timestamp=%d title=%s",
        earliest, timestamp, plex_item.title,
    )
    return {
        "found": True,
        "date": earliest,
        "timestamp": timestamp,
        "source": "radarr",
    }


def _handle_show(plex_item, config: AppConfig):
    if not config.sonarr:
        return {"found": False, "error": "Sonarr is not configured"}

    tvdb_id = _extract_guid(plex_item, "tvdb")
    if not tvdb_id:
        return {"found": False, "error": "No TVDb ID found for this item"}

    sonarr = SonarrClient(config.sonarr.url, config.sonarr.apiKey)
    series_id = sonarr.lookup_series_by_tvdb(tvdb_id)
    if not series_id:
        return {"found": False, "error": "Series not found in Sonarr"}

    earliest = sonarr.get_earliest_grab_date(series_id)
    if not earliest:
        return {"found": False, "error": "No download history found in Sonarr"}

    return {
        "found": True,
        "date": earliest,
        "timestamp": _iso_to_unix(earliest),
        "source": "sonarr",
    }


def _handle_episode(plex, plex_item, config: AppConfig):
    if not config.sonarr:
        return {"found": False, "error": "Sonarr is not configured"}

    season_number = getattr(plex_item, "parentIndex", None)
    episode_number = getattr(plex_item, "index", None)
    if season_number is None or episode_number is None:
        return {"found": False, "error": "Episode is missing season/episode number"}

    # Walk up to show to get TVDB ID (episodes don't carry their own)
    show_item = plex.server.fetchItem(plex_item.grandparentRatingKey)
    tvdb_id = _extract_guid(show_item, "tvdb")
    if not tvdb_id:
        return {"found": False, "error": "No TVDb ID found for this show"}

    sonarr = SonarrClient(config.sonarr.url, config.sonarr.apiKey)
    series_id = sonarr.lookup_series_by_tvdb(tvdb_id)
    if not series_id:
        return {"found": False, "error": "Series not found in Sonarr"}

    # Find the specific episode in Sonarr
    episodes = sonarr.get_episodes(series_id)
    matched_ep = None
    for ep in episodes:
        if ep.get("seasonNumber") == season_number and ep.get("episodeNumber") == episode_number:
            matched_ep = ep
            break

    if not matched_ep:
        return {
            "found": False,
            "error": f"Episode S{season_number:02d}E{episode_number:02d} not found in Sonarr",
        }

    logger.info(
        "download-date episode sonarr_ep_id=%s for S%02dE%02d title=%s",
        matched_ep["id"], season_number, episode_number, plex_item.title,
    )

    # Try episode-specific grab date first
    earliest = sonarr.get_episode_grab_date(matched_ep["id"])
    source = "sonarr"

    # Fall back to series-level grab date if no episode-specific history
    if not earliest:
        logger.info("download-date episode no episode history, falling back to series for S%02dE%02d", season_number, episode_number)
        earliest = sonarr.get_earliest_grab_date(series_id)
        source = "sonarr (series fallback)"

    if not earliest:
        return {"found": False, "error": "No download history found in Sonarr"}

    return {
        "found": True,
        "date": earliest,
        "timestamp": _iso_to_unix(earliest),
        "source": source,
    }
