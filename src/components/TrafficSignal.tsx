import { cn } from "@/lib/utils";

type SignalColor = "red" | "yellow" | "green" | "off";

interface TrafficSignalProps {
  id: number;
  name: string;
  currentColor: SignalColor;
  isSelected: boolean;
  onClick: () => void;
}

const TrafficSignal = ({ id, name, currentColor, isSelected, onClick }: TrafficSignalProps) => {
  const getLightClass = (color: SignalColor, targetColor: SignalColor) => {
    if (currentColor === targetColor) {
      switch (color) {
        case "red":
          return "bg-signal-red signal-glow-red";
        case "yellow":
          return "bg-signal-yellow signal-glow-yellow";
        case "green":
          return "bg-signal-green signal-glow-green";
        default:
          return "bg-signal-off";
      }
    }
    return "bg-signal-off";
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "relative cursor-pointer transition-all duration-300 group",
        "rounded-xl p-4 panel-gradient border-2",
        isSelected
          ? "border-primary ring-2 ring-primary/30 scale-105"
          : "border-panel-border hover:border-muted-foreground/50"
      )}
    >
      {/* Signal Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-status-online animate-pulse" />
          <span className="text-xs text-muted-foreground mono-font">SIGNAL {id}</span>
        </div>
        <span className="text-sm font-medium">{name}</span>
      </div>

      {/* Traffic Light Housing */}
      <div className="flex justify-center">
        <div className="bg-secondary/80 rounded-2xl p-3 space-y-3 border border-border">
          {/* Red Light */}
          <div
            className={cn(
              "w-14 h-14 rounded-full transition-all duration-500",
              getLightClass("red", "red")
            )}
          />
          {/* Yellow Light */}
          <div
            className={cn(
              "w-14 h-14 rounded-full transition-all duration-500",
              getLightClass("yellow", "yellow")
            )}
          />
          {/* Green Light */}
          <div
            className={cn(
              "w-14 h-14 rounded-full transition-all duration-500",
              getLightClass("green", "green")
            )}
          />
        </div>
      </div>

      {/* Current Status */}
      <div className="mt-4 text-center">
        <span
          className={cn(
            "text-xs font-semibold uppercase tracking-wider mono-font px-3 py-1 rounded-full",
            currentColor === "red" && "bg-signal-red/20 text-signal-red",
            currentColor === "yellow" && "bg-signal-yellow/20 text-signal-yellow",
            currentColor === "green" && "bg-signal-green/20 text-signal-green",
            currentColor === "off" && "bg-signal-off/20 text-muted-foreground"
          )}
        >
          {currentColor === "off" ? "STANDBY" : currentColor.toUpperCase()}
        </span>
      </div>

      {/* Selection Indicator */}
      {isSelected && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center animate-scale-in">
          <div className="w-2 h-2 bg-primary-foreground rounded-full" />
        </div>
      )}
    </div>
  );
};

export default TrafficSignal;
