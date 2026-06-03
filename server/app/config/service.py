import json
import os
from pathlib import Path

from .schema import AppConfig

# Defaults to server/config.json, but can be overridden (e.g. to point at a
# mounted volume in Docker) via the CONFIG_PATH environment variable.
CONFIG_PATH = Path(
    os.environ.get(
        "CONFIG_PATH",
        Path(__file__).resolve().parent.parent.parent / "config.json",
    )
)


class ConfigService:
    def __init__(self) -> None:
        self._cached: AppConfig | None = None

    def get_config(self) -> AppConfig | None:
        if self._cached is not None:
            return self._cached
        try:
            raw = CONFIG_PATH.read_text(encoding="utf-8")
            config = AppConfig.model_validate_json(raw)
            self._cached = config
            return config
        except Exception:
            return None

    def save_config(self, config: AppConfig) -> None:
        CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
        CONFIG_PATH.write_text(
            json.dumps(config.model_dump(), indent=2),
            encoding="utf-8",
        )
        self._cached = config

    def clear_cache(self) -> None:
        self._cached = None


config_service = ConfigService()
