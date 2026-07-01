import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface VideoInputProps {
  isAlertActive: boolean;
  onResetProgress?: () => void;
}

type Mode = "none" | "upload" | "live";

const VideoInput = ({ isAlertActive, onResetProgress }: VideoInputProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<Mode>("none");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setMode("upload");
      setStreamUrl(null); 
      setIsPlaying(false);
      setIsLoading(false);
    }
  };

  const handleDetectClick = async () => {
    setIsLoading(true);
    if (onResetProgress) onResetProgress();
    if (mode === "live") {
      setStreamUrl("http://localhost:8000/api/live");
      setIsPlaying(true);
      setTimeout(() => setIsLoading(false), 1500);
    } else if (mode === "upload" && selectedFile) {
      setIsPlaying(true);
      try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        
        const response = await fetch("http://localhost:8000/api/upload", {
          method: "POST",
          body: formData,
        });
        
        if (response.ok) {
           const data = await response.json();
           setStreamUrl(`http://localhost:8000/api/stream/${data.id}`);
           setTimeout(() => setIsLoading(false), 1000);
        }
      } catch (error) {
        console.error("Error uploading video:", error);
      }
    }
  };

  const handleLiveModeSelect = () => {
    setMode("live");
    setSelectedFile(null);
    setVideoSrc(null);
    setStreamUrl(null);
    setIsPlaying(false);
    setIsLoading(false);
  };

  return (
    <div className="panel-gradient rounded-xl border border-panel-border overflow-hidden col-span-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              isPlaying ? "bg-status-online animate-pulse" : "bg-muted-foreground"
            )}
          />
          <span className="text-sm font-medium">CC Camera Feed</span>
        </div>
        <span className="text-xs text-muted-foreground mono-font">
          {isLoading ? "MODEL IS LOADING..." : isPlaying ? "DETECTING" : mode === "live" ? "READY (LIVE)" : mode === "upload" ? "READY (UPLOAD)" : "NO FEED"}
        </span>
      </div>

      {/* Video Display */}
      <div className="relative aspect-video bg-secondary/50 flex flex-col items-center justify-center">
        {isLoading && !streamUrl && !videoSrc ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm text-white">
            <svg className="animate-spin h-10 w-10 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="font-semibold tracking-widest animate-pulse">MODEL IS STARTING UP...</p>
          </div>
        ) : null}

        {streamUrl && (mode === "live" || mode === "upload") ? (
          <img
            src={streamUrl}
            alt="Live stream"
            className="w-full h-full object-contain bg-black"
          />
        ) : videoSrc && mode === "upload" ? (
            <video
            src={videoSrc}
            autoPlay
            controls
            className="w-full h-full object-contain bg-black"
            onLoadedData={() => setIsLoading(false)}
            onEnded={() => setIsPlaying(false)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
            <svg
              className="w-16 h-16 mb-4 opacity-30"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <p className="text-sm">No video feed</p>
            <p className="text-xs text-muted-foreground/60">Select Live Mode or Upload a video</p>
          </div>
        )}

        {/* Scanning Overlay */}
        {isPlaying && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-4 left-4 flex items-center gap-2 bg-background/80 px-2 py-1 rounded text-xs z-20">
              <div className="w-2 h-2 rounded-full bg-signal-green animate-pulse" />
              <span className="mono-font">SCANNING FRAME</span>
            </div>
          </div>
        )}

        {/* Alert Overlay */}
        {isAlertActive && (
          <div className="absolute inset-0 bg-red-950/20 border-4 border-red-500 animate-pulse pointer-events-none z-20" />
        )}
      </div>

      {/* Controls */}
      <div className="p-4 flex flex-wrap gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <Button
          variant={mode === "live" ? "default" : "outline"}
          size="sm"
          onClick={handleLiveModeSelect}
          className="flex-1"
        >
          Live Camera
        </Button>

        <Button
          variant={mode === "upload" ? "default" : "outline"}
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          className="flex-1"
        >
          Upload Video
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleDetectClick}
          className="flex-1"
          disabled={mode === "none" || isLoading}
        >
          {isLoading ? "Starting..." : "Start Detecting"}
        </Button>
      </div>
    </div>
  );
};

export default VideoInput;
