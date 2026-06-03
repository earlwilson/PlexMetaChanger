from typing import Literal

from pydantic import BaseModel, model_validator


class PlexLibrary(BaseModel):
    key: str
    title: str
    type: str
    agent: str
    thumb: str | None = None
    updatedAt: int | None = None


class PlexMediaItem(BaseModel):
    ratingKey: str
    title: str
    type: str
    year: int | None = None
    thumb: str | None = None
    addedAt: int
    originallyAvailableAt: str | None = None
    summary: str | None = None
    childCount: int | None = None
    leafCount: int | None = None
    parentTitle: str | None = None
    grandparentTitle: str | None = None
    index: int | None = None
    parentIndex: int | None = None


class PaginatedResponse(BaseModel):
    items: list[PlexMediaItem]
    totalSize: int
    offset: int
    size: int


class DateUpdateRequest(BaseModel):
    addedAt: int | None = None
    originallyAvailableAt: str | None = None

    @model_validator(mode="after")
    def at_least_one_date(self):
        if self.addedAt is None and self.originallyAvailableAt is None:
            raise ValueError("At least one date field must be provided")
        return self


class BatchUpdateRequest(BaseModel):
    ratingKeys: list[str]
    addedAt: int | None = None
    originallyAvailableAt: str | None = None
    cascadeToEpisodes: bool | None = None

    @model_validator(mode="after")
    def at_least_one_date(self):
        if self.addedAt is None and self.originallyAvailableAt is None:
            raise ValueError("At least one date field must be provided")
        return self


class BatchUpdateResponse(BaseModel):
    success: list[str]
    failed: list[dict]


class LabelProcessRequest(BaseModel):
    labelName: str
    sectionIds: list[str]
    dateField: Literal["addedAt", "originallyAvailableAt"]
    dateValue: int | str
    removeLabel: bool


class LabelProcessResponse(BaseModel):
    processed: int
    failed: int
    errors: list[str]
