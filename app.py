from fastapi import FastAPI, File, UploadFile, Request
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
from ultralytics import YOLO
import tensorflow as tf
from tensorflow.keras.models import load_model
import os
import shutil
import asyncio
import time
import json
import uuid

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------- SSE EVENT SYSTEM --------------------
subscribers = set()

async def broadcast_event(event_data):
    # event_data is a dict
    for sub in subscribers:
        await sub.put(event_data)

@app.get("/api/events")
async def events_handler(request: Request):
    q = asyncio.Queue()
    subscribers.add(q)
    async def event_generator():
        try:
            while True:
                if await request.is_disconnected():
                    break
                try:
                    data = await asyncio.wait_for(q.get(), timeout=2.0)
                    yield f"data: {json.dumps(data)}\n\n"
                except asyncio.TimeoutError:
                    # Keep connection alive
                    yield ": keepalive\n\n"
        finally:
            subscribers.remove(q)
            
    # Need to run generator in a way that allows us to continuously loop 
    return StreamingResponse(
        (line async for line in event_generator()), 
        media_type="text/event-stream"
    )

# -------------------- FIXED DENSE --------------------
class FixedDense(tf.keras.layers.Dense):
    def __init__(self, **kwargs):
        kwargs.pop('quantization_config', None)
        super().__init__(**kwargs)

# -------------------- LOAD MODELS --------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
YOLO_PATH = os.path.join(BASE_DIR, "ambulance_live_mode", "yolov8n.pt")
KERAS_PATH = os.path.join(BASE_DIR, "ambulance_classifier.h5")

if not os.path.exists(YOLO_PATH) and os.path.exists(os.path.join(BASE_DIR, "yolov8n.pt")):
    YOLO_PATH = os.path.join(BASE_DIR, "yolov8n.pt")
if not os.path.exists(KERAS_PATH) and os.path.exists(os.path.join(BASE_DIR, "ambulance_live_mode", "ambulance_classifier.h5")):
     KERAS_PATH = os.path.join(BASE_DIR, "ambulance_live_mode", "ambulance_classifier.h5")

try:
    yolo_model = YOLO(YOLO_PATH)
    classifier = load_model(
        KERAS_PATH,
        custom_objects={"Dense": FixedDense}
    )
    print("Models loaded successfully.")
except Exception as e:
    print(f"Error loading models: {e}")

IMG_SIZE = 224
THRESHOLD = 0.15 
MOVEMENT_THRESHOLD = 5

def preprocess_crop(crop):
    crop = cv2.resize(crop, (IMG_SIZE, IMG_SIZE))
    crop = crop / 255.0
    crop = np.expand_dims(crop, axis=0)
    return crop

def process_frame(frame, previous_centers):
    results = yolo_model(frame, verbose=False)
    detected_ambulances = []
    
    # Store next centers
    new_centers = {}

    for i, r in enumerate(results):
        for j, box in enumerate(r.boxes):
            cls_id = int(box.cls[0])
            conf = float(box.conf[0])
            class_name = yolo_model.names[cls_id]

            if class_name in ["car", "truck", "bus"] and conf > 0.5:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                crop = frame[y1:y2, x1:x2]

                if crop.size == 0:
                    continue
                
                # Center
                cx = (x1 + x2) // 2
                cy = (y1 + y2) // 2
                box_id = f"{class_name}_{i}_{j}"  # naive id
                new_centers[box_id] = (cx, cy)

                pred = classifier.predict(preprocess_crop(crop), verbose=0)[0][0]
                
                # Convert to percentage (where pred close to 0 is high confidence)
                confidence_percent = (1.0 - pred) * 100

                # Movement detection
                moving = False
                # Simplistic tracking
                for k, prev_c in previous_centers.items():
                    dx = abs(cx - prev_c[0])
                    dy = abs(cy - prev_c[1])
                    if dx > MOVEMENT_THRESHOLD or dy > MOVEMENT_THRESHOLD:
                         if dx < 150 and dy < 150:
                             moving = True
                             break
                
                # FINAL DECISION: Confidence > 95% and moving
                if confidence_percent > 95 and moving:
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
                    
                    # Formatting text with percentage
                    label = f"MOVING AMBULANCE ({confidence_percent:.1f}%)"
                    cv2.putText(frame, label, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
                    detected_ambulances.append({"confidence": f"{confidence_percent:.1f}%"})
                     
    ret, buffer = cv2.imencode('.jpg', frame)
    frame_bytes = buffer.tobytes()
    return frame_bytes, detected_ambulances, new_centers

last_event_time = 0

async def notify_frontend(ambulances):
    global last_event_time
    current_time = time.time()
    
    if ambulances and (current_time - last_event_time > 5): # 5 second cooldown
        last_event_time = current_time
        # Since confidence is already a string with % in the new logic
        best_conf = ambulances[0]["confidence"] 
        
        event_dict = {
            "timestamp": time.strftime("%I:%M:%S %p"),
            "confidence": best_conf,
            "direction": "null (unknown)",
            "message": "Turn on the yellow for 2 sec to ensure safety"
        }
        print("Broadcasting Event:", event_dict)
        await broadcast_event(event_dict)

@app.get("/api/events")
async def sse_endpoint(request: Request):
    return await events_handler(request)

# Global camera to avoid strict mode double-locking
global_cap = None

async def generate_live_frames():
    global global_cap
    if global_cap is None or not global_cap.isOpened():
        global_cap = cv2.VideoCapture(0)
    
    # Retry opening
    for _ in range(5):
        if global_cap.isOpened():
            break
        await asyncio.sleep(1)
        global_cap = cv2.VideoCapture(0)

    if not global_cap.isOpened():
        print("Camera not opening")
        yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + b'' + b'\r\n')
        return

    previous_centers = {}
    try:
        while True:
            ret, frame = global_cap.read()
            if not ret:
                break

            frame_bytes, detected, previous_centers = process_frame(frame, previous_centers)
            if detected:
                asyncio.create_task(notify_frontend(detected))

            yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            await asyncio.sleep(0.01)
    finally:
        pass # Do not release global_cap here to allow stream reconnects

async def generate_video_frames(video_path: str):
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if not fps or fps <= 0:
        fps = 25
    delay = 1.0 / fps

    previous_centers = {}
    current_frame = 0
    try:
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            
            current_frame += 1
            frame_bytes, detected, previous_centers = process_frame(frame, previous_centers)
            if detected:
                asyncio.create_task(notify_frontend(detected))

            # Broadcast progress
            if current_frame % 10 == 0 or current_frame == total_frames:
                progress = int((current_frame / total_frames) * 100)
                await broadcast_event({"type": "progress", "progress": progress})

            yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            await asyncio.sleep(delay)
            
        # Broadcast completion
        await broadcast_event({
            "type": "completion", 
            "message": "Video successfully processed!"
        })
    finally:
        cap.release()
        try:
            os.remove(video_path)
        except Exception:
            pass

@app.get("/api/live")
async def live_feed():
    return StreamingResponse(generate_live_frames(), media_type="multipart/x-mixed-replace; boundary=frame")

import uuid

UPLOAD_SESSIONS = {}

@app.post("/api/upload")
async def upload_video(file: UploadFile = File(...)):
    session_id = str(uuid.uuid4())
    temp_file_path = f"temp_{session_id}_{file.filename}"
    with open(temp_file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    UPLOAD_SESSIONS[session_id] = temp_file_path
    return {"id": session_id}

@app.get("/api/stream/{session_id}")
async def stream_video(session_id: str):
    if session_id not in UPLOAD_SESSIONS:
        return {"error": "Invalid session"}
    video_path = UPLOAD_SESSIONS[session_id]
    return StreamingResponse(generate_video_frames(video_path), media_type="multipart/x-mixed-replace; boundary=frame")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
