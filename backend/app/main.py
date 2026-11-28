
import os
import pathlib
import logging
import asyncio
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.db.mongodb import connect_to_mongo, close_mongo_connection
from app.api.v1 import api_router


# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger("cognitrace")


_KNOWN_PLACEHOLDERS = {
    "sk-ant-your-real-key-here",
    "your_key_here",
    "REPLACE_ME",
    "your-api-key-here",
}


def _log_claude_config_check() -> None:
    """
    Safe startup check for ANTHROPIC_API_KEY.
    Never prints or logs the actual key value.
    """
    key = settings.ANTHROPIC_API_KEY

    key_exists = key is not None
    key_non_empty = bool(key)
    key_is_placeholder = key in _KNOWN_PLACEHOLDERS if key else False

    logger.info(
        "[CONFIG CHECK] ANTHROPIC_API_KEY variable exists  : %s",
        "YES" if key_exists else "NO"
    )

    logger.info(
        "[CONFIG CHECK] ANTHROPIC_API_KEY appears non-empty : %s",
        "YES" if key_non_empty else "NO"
    )

    if key_is_placeholder:
        logger.warning(
            "[CONFIG CHECK] ANTHROPIC_API_KEY is still the placeholder value. "
            "Claude question generation will fail with 401. "
            "Set a real key in your environment variables."
        )

    elif key_non_empty:
        logger.info(
            "[CONFIG CHECK] ANTHROPIC_API_KEY appears to be configured."
        )

    logger.info(
        "[CONFIG CHECK] CLAUDE_MODEL : %s",
        settings.CLAUDE_MODEL
    )

    workspace_id = settings.ANTHROPIC_WORKSPACE_ID

    if workspace_id:
        logger.info(
            "[CONFIG CHECK] ANTHROPIC_WORKSPACE_ID : SET"
        )
    else:
        logger.warning(
            "[CONFIG CHECK] ANTHROPIC_WORKSPACE_ID : NOT SET"
        )


# --------------------------------------------------
# Application Lifespan
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manage application startup and shutdown lifecycle.

    Background workers are disabled by default.
    Enable them using ENABLE_BACKGROUND_WORKERS=true.
    """

    logger.info(
        "Starting %s foundation service...",
        settings.PROJECT_NAME
    )

    _log_claude_config_check()

    # Connect to MongoDB
    await connect_to_mongo()

    tx_task = None
    cp_task = None

    # Read worker configuration
    enable_workers = (
        os.getenv("ENABLE_BACKGROUND_WORKERS", "false").lower()
        == "true"
    )

    if enable_workers:

        # Import workers only when explicitly enabled
        from app.workers.transcript_worker import run_worker_loop
        from app.workers.concept_worker import run_concept_worker_loop

        logger.info(
            "[TRANSCRIPT WORKER] Starting background processing service..."
        )

        tx_task = asyncio.create_task(
            run_worker_loop(run_once=False)
        )

        logger.info(
            "[CONCEPT WORKER] Starting background processing service..."
        )

        cp_task = asyncio.create_task(
            run_concept_worker_loop(run_once=False)
        )

    else:
        logger.info(
            "Background workers disabled. "
            "API running without background worker tasks."
        )

    app.state.tx_worker_task = tx_task
    app.state.cp_worker_task = cp_task

    # Application runs here
    yield

    # Shutdown
    logger.info(
        "Shutting down %s foundation service...",
        settings.PROJECT_NAME
    )

    tasks = [
        task for task in (tx_task, cp_task)
        if task is not None
    ]

    for task in tasks:
        task.cancel()

    if tasks:
        await asyncio.gather(
            *tasks,
            return_exceptions=True
        )

    await close_mongo_connection()


# --------------------------------------------------
# Create FastAPI Application
# --------------------------------------------------

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="CogniTrace Dataset Collection Platform API Foundation",
    version="1.0.0-foundation",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS Middleware
# --------------------------------------------------

if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


# --------------------------------------------------
# Exception Handlers
# --------------------------------------------------

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError
):
    """Handle API input validation failures gracefully."""

    logger.warning(
        "Validation error on %s %s: %s",
        request.method,
        request.url.path,
        exc.errors()
    )

    raw_errors = exc.errors()
    clean_errors = []

    for err in raw_errors:
        err_copy = dict(err)

        if "ctx" in err_copy and isinstance(err_copy["ctx"], dict):
            err_copy["ctx"] = {
                k: str(v) for k, v in err_copy["ctx"].items()
            }

        clean_errors.append(err_copy)

    first_msg = (
        clean_errors[0].get("msg", "Invalid API input provided.")
        if clean_errors
        else "Invalid API input provided."
    )

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Validation Error",
            "message": first_msg,
            "detail": first_msg,
            "details": clean_errors
        }
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(
    request: Request,
    exc: Exception
):
    """Handle unexpected errors without exposing internal stack traces."""

    logger.error(
        "Unhandled error processing %s %s: %s",
        request.method,
        request.url.path,
        str(exc),
        exc_info=True
    )

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": (
                "An unexpected error occurred while processing "
                "your request. Please try again later."
            )
        }
    )


# --------------------------------------------------
# Register API Router
# --------------------------------------------------

app.include_router(
    api_router,
    prefix=settings.API_V1_STR
)


# --------------------------------------------------
# Static Files
# --------------------------------------------------

_STATIC_DIR = pathlib.Path(__file__).parent / "static"

if _STATIC_DIR.exists():
    app.mount(
        "/static",
        StaticFiles(directory=str(_STATIC_DIR)),
        name="static"
    )


@app.get("/lecture")
@app.get("/monitor")
async def lecture_ui():
    """Serve the lecture and attention monitoring interface."""

    lecture_file = _STATIC_DIR / "lecture-player.html"

    if lecture_file.exists():
        return FileResponse(str(lecture_file))

    return JSONResponse(
        status_code=404,
        content={
            "message": "Lecture player interface file not found."
        }
    )


# --------------------------------------------------
# Frontend Directory Resolution
# --------------------------------------------------

def _resolve_frontend_dist_dir() -> Optional[pathlib.Path]:
    """Locate the built Vite frontend directory."""

    env_dir = os.getenv("FRONTEND_DIST_DIR")

    candidates = []

    if env_dir:
        candidates.append(pathlib.Path(env_dir))

    backend_dir = (
        pathlib.Path(__file__)
        .resolve()
        .parent
        .parent
        .parent
    )

    candidates.extend([
        backend_dir / "frontend_dist",
        backend_dir.parent / "frontend" / "dist",
    ])

    for candidate in candidates:

        if (candidate / "index.html").is_file():
            return candidate.resolve()

    return None


_FRONTEND_DIST_DIR = _resolve_frontend_dist_dir()

_SPA_FALLBACK_MOUNTED = False


# --------------------------------------------------
# Frontend SPA Fallback
# --------------------------------------------------

def mount_spa_fallback() -> None:
    """Register root and frontend fallback routes."""

    global _SPA_FALLBACK_MOUNTED

    if _SPA_FALLBACK_MOUNTED:
        return

    _SPA_FALLBACK_MOUNTED = True

    if _FRONTEND_DIST_DIR is not None:

        @app.get("/", include_in_schema=False)
        async def serve_spa_root():
            """Serve the compiled React frontend."""

            return FileResponse(
                str(_FRONTEND_DIST_DIR / "index.html")
            )

        @app.get("/{full_path:path}", include_in_schema=False)
        async def serve_spa_fallback(full_path: str):
            """Serve frontend files or React Router fallback."""

            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(
                    status_code=404,
                    detail="API endpoint not found."
                )

            candidate = (
                _FRONTEND_DIST_DIR / full_path
            ).resolve()

            if (
                candidate.is_relative_to(_FRONTEND_DIST_DIR)
                and candidate.is_file()
            ):
                return FileResponse(str(candidate))

            return FileResponse(
                str(_FRONTEND_DIST_DIR / "index.html")
            )

    else:

        @app.get("/")
        async def root():
            """Root landing endpoint for standalone backend."""

            return {
                "message": (
                    "Welcome to CogniTrace Dataset Collection "
                    "Platform API Foundation"
                ),
                "health_check": f"{settings.API_V1_STR}/health",
                "lecture_portal": "/lecture",
                "documentation": "/docs"
            }


# --------------------------------------------------
# Frontend Assets
# --------------------------------------------------

if _FRONTEND_DIST_DIR is not None:

    _FRONTEND_ASSETS_DIR = (
        _FRONTEND_DIST_DIR / "assets"
    )

    if _FRONTEND_ASSETS_DIR.is_dir():

        app.mount(
            "/assets",
            StaticFiles(directory=str(_FRONTEND_ASSETS_DIR)),
            name="frontend-assets"
        )


# --------------------------------------------------
# Mount SPA Fallback
# --------------------------------------------------

if os.getenv("DEFER_SPA_FALLBACK") != "1":
    mount_spa_fallback()
