import os
import cv2
import numpy as np
import base64
import logging
from pathlib import Path

# Configure YOLO settings to stay inside project directory
_base_dir = Path(__file__).resolve().parent.parent.parent
os.environ["YOLO_CONFIG_DIR"] = str(_base_dir / "models")

from ultralytics import YOLO

logger = logging.getLogger("cognitrace.mobile_detector")

MODEL_PATH = _base_dir / "models" / "yolov8n.pt"
if not MODEL_PATH.exists():
    # Fallback to backend/app/models/yolov8n.pt if present
    alt_path = Path(__file__).resolve().parent.parent / "models" / "yolov8n.pt"
    if alt_path.exists():
        MODEL_PATH = alt_path

class MobileDetectorService:
    _instance = None
    _model = None

    @classmethod
    def get_model(cls):
        if cls._model is None:
            if not MODEL_PATH.exists():
                logger.error(f"YOLO model not found at {MODEL_PATH}")
                raise FileNotFoundError(f"Model file {MODEL_PATH} missing")
            logger.info(f"Loading YOLO model from {MODEL_PATH}")
            cls._model = YOLO(str(MODEL_PATH))
            # Set to CPU or GPU mode safely
            cls._model.to("cpu")
        return cls._model

    @classmethod
    def detect_mobile_in_frame(cls, frame_b64: str, conf_threshold: float = 0.40):
        """
        Receives base64 encoded frame, runs YOLO phone detection,
        calculates camera area percentage, draws bounding box,
        and returns detection metadata.
        
        Formula:
          Mobile Area = Box Width * Box Height
          Camera Area = Frame Width * Frame Height
          Detection % = (Mobile Area / Camera Area) * 100
        """
        try:
            # Strip header if present (data:image/jpeg;base64,...)
            if "," in frame_b64:
                frame_b64 = frame_b64.split(",", 1)[1]

            img_bytes = base64.b64decode(frame_b64)
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

            if img is None:
                return {
                    "detected": False,
                    "count": 0,
                    "percentage": 0.0,
                    "confidence": 0.0,
                    "boxes": [],
                    "annotated_frame": None,
                    "error": "Failed to decode frame"
                }

            frame_h, frame_w, _ = img.shape
            camera_area = frame_w * frame_h

            model = cls.get_model()
            # Predict only class 67 (cell phone) with high accuracy
            results = model.predict(source=img, classes=[67], conf=conf_threshold, verbose=False)

            detected_boxes = []
            total_phone_area = 0
            max_conf = 0.0

            annotated_img = img.copy()

            if len(results) > 0 and results[0].boxes is not None:
                for box in results[0].boxes:
                    coords = box.xyxy[0].cpu().numpy() # [x1, y1, x2, y2]
                    conf = float(box.conf[0].cpu().numpy())
                    cls_id = int(box.cls[0].cpu().numpy())

                    x1, y1, x2, y2 = map(int, coords)
                    # Clamp to bounds
                    x1 = max(0, min(frame_w - 1, x1))
                    y1 = max(0, min(frame_h - 1, y1))
                    x2 = max(0, min(frame_w, x2))
                    y2 = max(0, min(frame_h, y2))

                    w = max(0, x2 - x1)
                    h = max(0, y2 - y1)
                    box_area = w * h
                    total_phone_area += box_area

                    if conf > max_conf:
                        max_conf = conf

                    # Compute individual box percentage
                    box_percentage = round((box_area / camera_area) * 100, 2) if camera_area > 0 else 0.0

                    detected_boxes.append({
                        "x": x1,
                        "y": y1,
                        "width": w,
                        "height": h,
                        "confidence": round(conf * 100, 1),
                        "percentage": box_percentage,
                        "label": "MOBILE PHONE"
                    })

                    # Draw prominent red rectangle around mobile
                    cv2.rectangle(annotated_img, (x1, y1), (x2, y2), (0, 0, 255), 3)

                    # Label background banner
                    label_text = f"MOBILE PHONE: {box_percentage}% (Conf: {int(conf * 100)}%)"
                    (tw, th), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
                    cv2.rectangle(annotated_img, (x1, max(0, y1 - th - 10)), (x1 + tw + 10, y1), (0, 0, 255), -1)
                    cv2.putText(
                        annotated_img,
                        label_text,
                        (x1 + 5, y1 - 5),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.55,
                        (255, 255, 255),
                        2,
                        cv2.LINE_AA
                    )

            # Cap total area percentage at 100.0%
            detection_percentage = min(100.0, (total_phone_area / camera_area) * 100) if camera_area > 0 else 0.0
            detection_percentage = round(detection_percentage, 2)

            detected = len(detected_boxes) > 0 and detection_percentage > 0.0

            # Encode annotated frame back to base64 jpeg if mobile detected
            annotated_b64 = None
            if detected:
                _, buffer = cv2.imencode(".jpg", annotated_img, [cv2.IMWRITE_JPEG_QUALITY, 80])
                annotated_b64 = "data:image/jpeg;base64," + base64.b64encode(buffer).decode("utf-8")

            return {
                "detected": detected,
                "count": len(detected_boxes),
                "percentage": detection_percentage,
                "confidence": round(max_conf * 100, 1),
                "boxes": detected_boxes,
                "annotated_frame": annotated_b64,
                "frame_width": frame_w,
                "frame_height": frame_h
            }

        except Exception as e:
            logger.error(f"Mobile detection error: {str(e)}", exc_info=True)
            return {
                "detected": False,
                "count": 0,
                "percentage": 0.0,
                "confidence": 0.0,
                "boxes": [],
                "annotated_frame": None,
                "error": str(e)
            }
