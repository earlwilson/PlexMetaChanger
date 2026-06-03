from app.config.service import config_service
from app.config.schema import AppConfig


class NotConfiguredError(Exception):
    pass


def require_config() -> AppConfig:
    config = config_service.get_config()
    if config is None:
        raise NotConfiguredError()
    return config
