from pydantic import BaseModel


class SonarrConfig(BaseModel):
    url: str
    apiKey: str


class RadarrConfig(BaseModel):
    url: str
    apiKey: str


class AppConfig(BaseModel):
    plexUrl: str
    plexToken: str
    sonarr: SonarrConfig | None = None
    radarr: RadarrConfig | None = None
