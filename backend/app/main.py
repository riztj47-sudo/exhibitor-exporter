from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .models import DirectoryRequest, Exhibitor
from .scraper import scrape_directory

app = FastAPI(title="Exhibitor Exporter")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.post("/api/extract", response_model=list[Exhibitor])
async def extract(payload: DirectoryRequest):
    try:
        return await scrape_directory(str(payload.url))
    except Exception as exc:
        message = str(exc)
        if not message:
            message = "We couldn't read that page."
        raise HTTPException(status_code=400, detail=message[:300]) from exc


static_dir = Path(__file__).resolve().parent.parent / "static"
if static_dir.is_dir():
    app.mount("/assets", StaticFiles(directory=static_dir / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    async def frontend(path: str):
        requested = (static_dir / path).resolve()
        if requested.is_relative_to(static_dir.resolve()) and requested.is_file():
            return FileResponse(requested)
        return FileResponse(static_dir / "index.html")
