# AI-Powered Ambulance Detection & Traffic Control System

An integrated real-time traffic monitoring dashboard that uses computer vision to detect ambulances and automate emergency traffic alerts. This project combines a **FastAPI** backend (YOLOv8 + Keras) with a high-performance **React** frontend.

## 🚀 Key Features

- **Live Camera Mode**: Real-time detection using the local web camera.
- **Video Upload Mode**: Process uploaded videos with frame-by-frame analysis.
- **Dual-Model Processing**:
  - **YOLOv8**: For high-speed vehicle localization.
  - **Custom CNN (Keras)**: For precise ambulance classification.
- **Movement Tracking**: Intelligently identifies if the ambulance is in motion before triggering.
- **Real-Time Alerts (SSE)**: Instant browser notifications via Server-Sent Events when an ambulance is detected (>95% confidence).
- **Progress Tracking**: Visual progress bar for video processing status.
- **Traffic Signal Management**: Interactive UI for manual signal overrides during emergencies.

## 🛠️ Technology Stack

### Backend
- **Python / FastAPI**: High-performance API framework.
- **OpenCV**: Image processing and MJPEG streaming.
- **Ultralytics (YOLOv8)**: Real-time object detection.
- **TensorFlow / Keras**: Deep learning classifier for ambulance identification.
- **AsyncIO**: For concurrent frame processing and SSE broadcasting.

### Frontend
- **React / Vite**: Modern UI framework.
- **Tailwind CSS**: Sleek, responsive design.
- **Radix UI / Shadcn**: Premium UI components.
- **Lucide React**: Iconography.

## 📥 Installation & Setup

### Prerequisites
- Python 3.9+
- Node.js 18+

### 1. Backend Setup
```bash
# Install Python dependencies
pip install -r requirements.txt

# Start the FastAPI server
python app.py
```
*The backend will be running on `http://localhost:8000`.*

### 2. Frontend Setup
```bash
# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
```
*The frontend will be running on `http://localhost:5173`.*

## 🧠 How It Works

1. **Detection**: YOLOv8 scans the incoming frame to find vehicles (Cars, Trucks, Buses).
2. **Classification**: Each detected vehicle is cropped and passed to the `ambulance_classifier.h5` model.
3. **Verification**: The system checks if the vehicle's position has changed across frames (movement).
4. **Alerting**: If `confidence > 95%` and `movement == True`, the backend draws a red boundary and broadcasts an alert to the React UI instantly.

## 📂 Project Structure

- `app.py`: Main FastAPI backend with MJPEG and SSE implementation.
- `src/`: React source code (Pages, Components, Hooks).
- `ambulance_classifier.h5`: Trained Keras model for ambulance identification.
- `yolov8n.pt`: YOLOv8 weights for vehicle detection.

## 📜 License
This project is developed for educational and research purposes in automated traffic management systems.
