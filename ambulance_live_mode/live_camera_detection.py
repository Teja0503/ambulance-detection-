from ultralytics import YOLO
from tensorflow.keras.models import load_model
import tensorflow as tf
import cv2
import numpy as np

# -------------------- LOAD YOLO --------------------
yolo_model = YOLO("yolov8n.pt")

# -------------------- FIXED DENSE --------------------
class FixedDense(tf.keras.layers.Dense):
    def __init__(self, **kwargs):
        kwargs.pop('quantization_config', None)
        super().__init__(**kwargs)

classifier = load_model(
    "ambulance_classifier.h5",
    custom_objects={"Dense": FixedDense}
)

# -------------------- CONSTANTS --------------------
IMG_SIZE = 224

# 🔥 IMPORTANT: adjusted for YOUR model
THRESHOLD = 0.15   # lowered because your model gives max ~0.2

def preprocess_crop(crop):
    crop = cv2.resize(crop, (IMG_SIZE, IMG_SIZE))
    crop = crop / 255.0
    crop = np.expand_dims(crop, axis=0)
    return crop

# -------------------- CAMERA --------------------
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("❌ Camera not opening")
    exit()

print("📷 Live camera started. Press 'Q' to stop.")

# -------------------- MAIN LOOP --------------------
while True:
    ret, frame = cap.read()
    if not ret:
        break

    results = yolo_model(frame, verbose=False)

    for r in results:
        for box in r.boxes:
            cls_id = int(box.cls[0])
            conf = float(box.conf[0])
            class_name = yolo_model.names[cls_id]

            # Only vehicles
            if class_name in ["car", "truck", "bus"] and conf > 0.5:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                crop = frame[y1:y2, x1:x2]

                if crop.size == 0:
                    continue

                pred = classifier.predict(preprocess_crop(crop), verbose=0)[0][0]

                # Debug print
                print("Ambulance probability:", pred)

                # 🔥 FINAL DETECTION LOGIC (adjusted to your model)
                if pred > THRESHOLD:
                    cv2.rectangle(frame, (x1, y1), (x2, y2),
                                  (0, 0, 255), 3)
                    cv2.putText(frame, "AMBULANCE",
                                (x1, y1 - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.8,
                                (0, 0, 255), 2)

                    print("🚑 AMBULANCE DETECTED")

    # Show frame
    cv2.imshow("Live Ambulance Detection", frame)

    # Press Q to stop
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# -------------------- CLEANUP --------------------
cap.release()
cv2.destroyAllWindows()

print("✅ Live camera stopped")