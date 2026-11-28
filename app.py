import os
import sys
import pathlib
import uvicorn

_ROOT_DIR = pathlib.Path(__file__).resolve().parent
_BACKEND_DIR = _ROOT_DIR / "backend"

if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

os.environ.setdefault("FRONTEND_DIST_DIR", str(_BACKEND_DIR / "frontend_dist"))
os.environ.setdefault("YOLO_CONFIG_DIR", str(_BACKEND_DIR / "models"))
os.environ.setdefault("MPLCONFIGDIR", "/tmp/matplotlib")
os.environ.setdefault("DEBUG", "False")

from app.main import app  # noqa: E402

if __name__ == "__main__":
    port = int(os.getenv("PORT", os.getenv("GRADIO_SERVER_PORT", "7860")))
    uvicorn.run(app, host="0.0.0.0", port=port)
