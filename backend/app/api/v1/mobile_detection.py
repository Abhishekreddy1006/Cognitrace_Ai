from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
import json
import logging
from app.services.mobile_detector_service import MobileDetectorService

logger = logging.getLogger("cognitrace.mobile_detector_api")

router = APIRouter()

class FrameDetectRequest(BaseModel):
    image: str # Base64 image
    conf: float = 0.40

@router.post("/detect")
async def detect_mobile_frame(req: FrameDetectRequest):
    """
    HTTP POST endpoint for mobile detection on a single base64 image frame.
    Calculates Area = Width * Height, Detection % = (Mobile Area / Camera Area) * 100.
    """
    result = MobileDetectorService.detect_mobile_in_frame(req.image, conf_threshold=req.conf)
    return result

@router.websocket("/ws")
async def websocket_mobile_detector(websocket: WebSocket):
    """
    Real-Time WebSocket endpoint for streaming webcam frames and getting
    immediate detection percentage, bounding boxes, and pause/alert flags.
    """
    await websocket.accept()
    logger.info("Mobile detector WebSocket connected.")
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                frame_data = msg.get("image")
                conf = float(msg.get("conf", 0.38))

                if not frame_data:
                    await websocket.send_text(json.dumps({"error": "No image data"}))
                    continue

                # Run YOLO mobile detection
                res = MobileDetectorService.detect_mobile_in_frame(frame_data, conf_threshold=conf)
                await websocket.send_text(json.dumps(res))
            except json.JSONDecodeError:
                # Raw base64 string directly
                res = MobileDetectorService.detect_mobile_in_frame(data, conf_threshold=0.38)
                await websocket.send_text(json.dumps(res))
            except Exception as e:
                logger.error(f"Error processing frame: {e}")
                await websocket.send_text(json.dumps({
                    "detected": False,
                    "percentage": 0.0,
                    "confidence": 0.0,
                    "boxes": [],
                    "error": str(e)
                }))
    except WebSocketDisconnect:
        logger.info("Mobile detector WebSocket disconnected.")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
