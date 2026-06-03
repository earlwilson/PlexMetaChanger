from __future__ import annotations

import logging

import requests

logger = logging.getLogger(__name__)


class ArrClient:
    """Base class for Sonarr/Radarr API interaction."""

    def __init__(self, base_url: str, api_key: str) -> None:
        self._base_url = base_url.rstrip("/")
        self._session = requests.Session()
        self._session.headers["X-Api-Key"] = api_key

    def test_connection(self) -> bool:
        try:
            resp = self._session.get(
                f"{self._base_url}/api/v3/system/status", timeout=10,
            )
            return resp.status_code == 200
        except Exception:
            return False


class RadarrClient(ArrClient):
    def lookup_movie_by_tmdb(self, tmdb_id: str) -> int | None:
        resp = self._session.get(
            f"{self._base_url}/api/v3/movie/lookup",
            params={"term": f"tmdb:{tmdb_id}"},
            timeout=10,
        )
        resp.raise_for_status()
        for movie in resp.json():
            if str(movie.get("tmdbId")) == str(tmdb_id) and movie.get("id"):
                return movie["id"]
        return None

    def get_earliest_grab_date(self, movie_id: int) -> str | None:
        resp = self._session.get(
            f"{self._base_url}/api/v3/history/movie",
            params={"movieId": movie_id, "includeMovie": "false"},
            timeout=10,
        )
        resp.raise_for_status()
        grabbed_dates = [
            r["date"]
            for r in resp.json()
            if r.get("eventType") == "grabbed" and r.get("date")
        ]
        if not grabbed_dates:
            return None
        grabbed_dates.sort()
        return grabbed_dates[0]


class SonarrClient(ArrClient):
    def lookup_series_by_tvdb(self, tvdb_id: str) -> int | None:
        resp = self._session.get(
            f"{self._base_url}/api/v3/series/lookup",
            params={"term": f"tvdb:{tvdb_id}"},
            timeout=10,
        )
        resp.raise_for_status()
        for series in resp.json():
            if series.get("id"):
                return series["id"]
        return None

    def get_episodes(self, series_id: int) -> list[dict]:
        resp = self._session.get(
            f"{self._base_url}/api/v3/episode",
            params={"seriesId": series_id},
            timeout=15,
        )
        resp.raise_for_status()
        return resp.json()

    def get_episode_grab_date(self, episode_id: int) -> str | None:
        resp = self._session.get(
            f"{self._base_url}/api/v3/history",
            params={
                "episodeId": episode_id,
                "pageSize": 100,
                "sortDirection": "ascending",
                "sortKey": "date",
            },
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        records = data.get("records", data) if isinstance(data, dict) else data
        grabbed_dates = [
            r["date"]
            for r in records
            if r.get("eventType") == "grabbed" and r.get("date")
        ]
        if not grabbed_dates:
            return None
        grabbed_dates.sort()
        return grabbed_dates[0]

    def get_earliest_grab_date(self, series_id: int) -> str | None:
        resp = self._session.get(
            f"{self._base_url}/api/v3/history",
            params={
                "seriesId": series_id,
                "includeEpisode": "false",
                "pageSize": 1000,
                "sortDirection": "ascending",
                "sortKey": "date",
            },
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        records = data.get("records", data) if isinstance(data, dict) else data
        grabbed_dates = [
            r["date"]
            for r in records
            if r.get("eventType") == "grabbed" and r.get("date")
        ]
        if not grabbed_dates:
            return None
        grabbed_dates.sort()
        return grabbed_dates[0]
