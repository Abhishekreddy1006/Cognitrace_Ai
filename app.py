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
os.environ["DEFER_SPA_FALLBACK"] = "1"

from app.main import app, mount_spa_fallback  # noqa: E402

try:
    import gradio as gr
    import spaces

    @spaces.GPU
    def gpu_status_check(prompt: str = "ready") -> str:
        """ZeroGPU-decorated handler required for Hugging Face ZeroGPU Space startup."""
        return f"CogniTrace ZeroGPU worker: {prompt}"

    with gr.Blocks(title="CogniTrace ZeroGPU Status") as demo:
        gr.Markdown("## CogniTrace Platform\nMain UI is served at `/` and API docs at `/docs`.")
        status_input = gr.Textbox(value="ready", label="Status Check")
        status_output = gr.Textbox(label="Worker Response")
        check_btn = gr.Button("Ping ZeroGPU Worker")
        check_btn.click(fn=gpu_status_check, inputs=status_input, outputs=status_output)

    app = gr.mount_gradio_app(app, demo, path="/gradio")
except ImportError:
    pass

mount_spa_fallback()

if __name__ == "__main__":
    port = int(os.getenv("PORT", os.getenv("GRADIO_SERVER_PORT", "7860")))
    uvicorn.run(app, host="0.0.0.0", port=port)
