from pydantic import BaseModel, HttpUrl


class DirectoryRequest(BaseModel):
    url: HttpUrl


class Exhibitor(BaseModel):
    name: str
    website: str | None = None
