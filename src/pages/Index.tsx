import { useState, useEffect } from "react";
import VideoInput from "@/components/VideoInput";
import TrafficSignal from "@/components/TrafficSignal";
import SignalControlPanel from "@/components/SignalControlPanel";
import AlertBanner from "@/components/AlertBanner";

type SignalColor = "red" | "yellow" | "green" | "off";

interface SignalState {
  id: number;
  name: string;
  color: SignalColor;
}

const Index = () => {
  const [isAlertActive, setIsAlertActive] = useState(false);
  const [alertData, setAlertData] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [selectedSignal, setSelectedSignal] = useState<number | null>(null);
  const [signals, setSignals] = useState<SignalState[]>([
    { id: 1, name: "North", color: "red" },
    { id: 2, name: "East", color: "red" },
    { id: 3, name: "South", color: "red" },
    { id: 4, name: "West", color: "red" },
  ]);

  const signalNames = signals.reduce((acc, s) => {
    acc[s.id] = s.name;
    return acc;
  }, {} as Record<number, string>);

  useEffect(() => {
    const eventSource = new EventSource("http://localhost:8000/api/events");

    eventSource.onmessage = (event) => {
      if (event.data === "keepalive") return;
      try {
        const data = JSON.parse(event.data);
        console.log("SSE Received:", data);
        
        if (data.type === "completion") {
          setSuccessMessage(data.message);
          setProgress(100);
          setTimeout(() => {
             setSuccessMessage(null);
             setProgress(null);
          }, 6000);
        } else if (data.type === "progress") {
          setProgress(data.progress);
        } else {
          setAlertData(data);
          setIsAlertActive(true);
        }
      } catch (err) {}
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleDismissAlert = () => {
    setIsAlertActive(false);
    setAlertData(null);
    setSelectedSignal(null);
  };

  const handleSignalSelect = (id: number) => {
    setSelectedSignal(id);
  };

  const handleChangeColor = (color: "red" | "yellow" | "green") => {
    if (selectedSignal === null) return;
    setSignals((prev) =>
      prev.map((s) => (s.id === selectedSignal ? { ...s, color } : s))
    );
  };

  return (
    <div className={`min-h-screen bg-background p-4 md:p-6 lg:p-8 transition-colors duration-300 ${isAlertActive ? 'bg-red-950/20' : ''}`}>
      {/* Header */}
      <header className={`mb-6 transition-all ${isAlertActive ? 'animate-pulse' : ''}`}>
        <div className="flex items-center gap-3 mb-2">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isAlertActive ? 'bg-red-600' : 'bg-primary/20'}`}>
            <svg
              className={`w-6 h-6 ${isAlertActive ? 'text-white' : 'text-primary'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div>
            <h1 className={`text-2xl font-bold ${isAlertActive ? 'text-red-500' : ''}`}>Traffic Control System {isAlertActive && " - EMERGENCY"}</h1>
            <p className="text-sm text-muted-foreground">
              Emergency Vehicle Detection & Signal Management
            </p>
          </div>
        </div>
      </header>

      {/* Primary Video Feed Array (Takes upper half/majority) */}
      <div className="mb-8 w-full max-w-5xl mx-auto space-y-4">
        <VideoInput 
          isAlertActive={isAlertActive} 
          onResetProgress={() => {
            setProgress(0);
          }} 
        />
        
        {progress !== null && (
          <div className="w-full bg-secondary/30 rounded-full h-4 overflow-hidden border border-panel-border relative">
            <div 
              className="bg-primary h-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[10px] font-bold text-white drop-shadow-md mono-font">
                PROCESSING: {progress}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Alert Pop-up */}
      {isAlertActive && alertData && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="bg-red-950 border-2 border-red-500 rounded-lg p-4 w-72 shadow-[0_0_30px_rgba(239,68,68,0.6)] animate-in slide-in-from-right-8 fade-in duration-300">
            <h2 className="text-lg font-bold text-red-500 mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 alert-pulse"></span>
              DETECTED
            </h2>
            <div className="space-y-1 mb-3 text-red-200 text-sm">
              <p className="flex justify-between"><span>Time:</span> <span className="mono-font">{alertData.timestamp}</span></p>
              <p className="flex justify-between"><span>Confidence:</span> <span className="mono-font">{alertData.confidence}</span></p>
              <p className="flex justify-between"><span>Direction:</span> <span className="mono-font">{alertData.direction}</span></p>
              <div className="bg-red-900/50 p-2 rounded mt-2 border border-red-800">
                <p className="text-xs text-white font-medium">⚠️ {alertData.message}</p>
              </div>
            </div>
            <button 
              onClick={handleDismissAlert}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 px-3 text-sm rounded transition-colors"
            >
              Turn Off Alert
            </button>
          </div>
        </div>
      )}

      {/* Success Pop-up */}
      {successMessage && (
        <div className="fixed top-6 right-6 z-50">
          <div className="bg-green-950 border border-green-500 text-green-400 rounded-lg p-4 shadow-[0_0_20px_rgba(34,197,94,0.4)] animate-in slide-in-from-top fade-in duration-300">
            <h2 className="text-md font-bold mb-1">✅ Success</h2>
            <p className="text-sm">{successMessage}</p>
          </div>
        </div>
      )}

      {/* Traffic Signals (Smaller, at bottom) */}
      <div className="max-w-3xl mx-auto border-t border-border pt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-md font-semibold text-muted-foreground">Manual Override Traffic Signals</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 scale-90 origin-top">
          {signals.map((signal) => (
            <TrafficSignal
              key={signal.id}
              id={signal.id}
              name={signal.name}
              currentColor={signal.color}
              isSelected={selectedSignal === signal.id}
              onClick={() => handleSignalSelect(signal.id)}
            />
          ))}
        </div>

        <div className="scale-90 origin-top">
          <SignalControlPanel
            selectedSignal={selectedSignal}
            signalNames={signalNames}
            onChangeColor={handleChangeColor}
          />
        </div>
      </div>

      {/* Footer Status */}
      <footer className="mt-8 pt-6 border-t border-border">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-status-online" />
              <span>System Online</span>
            </div>
            <span className="mono-font">SSE Active</span>
          </div>
          <span className="mono-font">Traffic Control Dashboard v2.0</span>
        </div>
      </footer>
    </div>
  );
};

export default Index;
