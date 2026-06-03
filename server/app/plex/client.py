from __future__ import annotations

import logging
from datetime import datetime, date, timezone

from plexapi.server import PlexServer

from app.config.schema import AppConfig
from .models import PlexLibrary, PlexMediaItem, PaginatedResponse

logger = logging.getLogger(__name__)


class PlexClient:
    def __init__(self, base_url: str, token: str) -> None:
        self._base_url = base_url.rstrip("/")
        self._token = token
        self._server: PlexServer | None = None

    @property
    def server(self) -> PlexServer:
        if self._server is None:
            self._server = PlexServer(self._base_url, self._token)
        return self._server

    def test_connection(self) -> bool:
        try:
            self.server.library.sections()
            return True
        except Exception:
            return False

    def get_libraries(self) -> list[PlexLibrary]:
        sections = self.server.library.sections()
        return [
            PlexLibrary(
                key=str(s.key),
                title=s.title,
                type=s.type,
                agent=getattr(s, "agent", ""),
                thumb=getattr(s, "thumb", None),
                updatedAt=_dt_to_unix(getattr(s, "updatedAt", None)),
            )
            for s in sections
        ]

    def get_library_items(
        self,
        section_id: str,
        start: int = 0,
        size: int = 25,
        sort: str | None = None,
        search: str | None = None,
    ) -> PaginatedResponse:
        key = f"/library/sections/{section_id}/all"
        params: dict[str, str] = {
            "X-Plex-Container-Start": str(start),
            "X-Plex-Container-Size": str(size),
            "includeMedia": "1",
        }
        if sort:
            params["sort"] = sort
        if search:
            params["title"] = search

        # Use server.query to get XML with pagination metadata
        data = self.server.query(key, params=params)
        total_size = int(data.attrib.get("totalSize", 0))
        offset = int(data.attrib.get("offset", start))
        size_returned = int(data.attrib.get("size", 0))

        items = [_map_xml_item(elem) for elem in data]
        return PaginatedResponse(
            items=items,
            totalSize=total_size,
            offset=offset,
            size=size_returned,
        )

    def get_metadata_item(self, rating_key: str) -> PlexMediaItem:
        item = self.server.fetchItem(int(rating_key))
        return _map_plex_item(item)

    def get_children(self, rating_key: str) -> list[PlexMediaItem]:
        # Use query to fetch children generically (works for shows→seasons and seasons→episodes)
        data = self.server.query(f"/library/metadata/{rating_key}/children")
        return [_map_xml_item(elem) for elem in data]

    def update_dates(
        self,
        rating_key: str,
        added_at: int | None = None,
        originally_available_at: str | None = None,
    ) -> None:
        item = self.server.fetchItem(int(rating_key))
        edit_kwargs: dict[str, str] = {}

        if added_at is not None:
            dt = datetime.fromtimestamp(added_at, tz=timezone.utc)
            edit_kwargs["addedAt.value"] = dt.strftime("%Y-%m-%d %H:%M:%S")
            logger.info(
                "updateDates ratingKey=%s type=%s addedAt.value=%s (unix=%d)",
                rating_key, item.type, edit_kwargs["addedAt.value"], added_at,
            )

        if originally_available_at is not None:
            edit_kwargs["originallyAvailableAt.value"] = originally_available_at
            edit_kwargs["originallyAvailableAt.locked"] = "1"
            logger.info(
                "updateDates ratingKey=%s originallyAvailableAt.value=%s",
                rating_key, originally_available_at,
            )

        if edit_kwargs:
            item.edit(**edit_kwargs)
            logger.info("updateDates succeeded for ratingKey=%s", rating_key)

    def search_by_label(self, section_id: str, label_name: str) -> list[PlexMediaItem]:
        section = self.server.library.sectionByID(int(section_id))
        items = section.search(label=label_name)
        return [_map_plex_item(item) for item in items]

    def remove_label(self, rating_key: str, label_name: str) -> None:
        item = self.server.fetchItem(int(rating_key))
        item.removeLabel(label_name)


# --- Helpers ---

def _dt_to_unix(val) -> int | None:
    if val is None:
        return None
    if isinstance(val, datetime):
        return int(val.timestamp())
    if isinstance(val, (int, float)):
        return int(val)
    return None


def _date_to_str(val) -> str | None:
    if val is None:
        return None
    if isinstance(val, (datetime, date)):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, str):
        return val
    return None


def _map_plex_item(item) -> PlexMediaItem:
    """Map a plexapi media object to our PlexMediaItem model."""
    return PlexMediaItem(
        ratingKey=str(item.ratingKey),
        title=item.title or "",
        type=item.type or "",
        year=getattr(item, "year", None),
        thumb=getattr(item, "thumb", None),
        addedAt=_dt_to_unix(getattr(item, "addedAt", None)) or 0,
        originallyAvailableAt=_date_to_str(getattr(item, "originallyAvailableAt", None)),
        summary=getattr(item, "summary", None),
        childCount=getattr(item, "childCount", None),
        leafCount=getattr(item, "leafCount", None),
        parentTitle=getattr(item, "parentTitle", None),
        grandparentTitle=getattr(item, "grandparentTitle", None),
        index=getattr(item, "index", None),
        parentIndex=getattr(item, "parentIndex", None),
    )


def _map_xml_item(elem) -> PlexMediaItem:
    """Map an XML Element from server.query() to our PlexMediaItem model."""
    added_at_raw = elem.attrib.get("addedAt")
    added_at = int(added_at_raw) if added_at_raw else 0

    return PlexMediaItem(
        ratingKey=elem.attrib.get("ratingKey", ""),
        title=elem.attrib.get("title", ""),
        type=elem.attrib.get("type", ""),
        year=_int_or_none(elem.attrib.get("year")),
        thumb=elem.attrib.get("thumb"),
        addedAt=added_at,
        originallyAvailableAt=elem.attrib.get("originallyAvailableAt"),
        summary=elem.attrib.get("summary"),
        childCount=_int_or_none(elem.attrib.get("childCount")),
        leafCount=_int_or_none(elem.attrib.get("leafCount")),
        parentTitle=elem.attrib.get("parentTitle"),
        grandparentTitle=elem.attrib.get("grandparentTitle"),
        index=_int_or_none(elem.attrib.get("index")),
        parentIndex=_int_or_none(elem.attrib.get("parentIndex")),
    )


def _int_or_none(val: str | None) -> int | None:
    if val is None:
        return None
    try:
        return int(val)
    except (ValueError, TypeError):
        return None


# --- Singleton cache ---

_cached_client: PlexClient | None = None
_cached_key: str | None = None


def get_plex_client(config: AppConfig) -> PlexClient:
    global _cached_client, _cached_key
    key = f"{config.plexUrl}::{config.plexToken}"
    if _cached_client is not None and _cached_key == key:
        return _cached_client
    _cached_client = PlexClient(config.plexUrl, config.plexToken)
    _cached_key = key
    return _cached_client
