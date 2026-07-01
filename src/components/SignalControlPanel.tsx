import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type SignalColor = "red" | "yellow" | "green";

interface SignalControlPanelProps {
  selectedSignal: number | null;
  signalNames: Record<number, string>;
  onChangeColor: (color: SignalColor) => void;
}

const SignalControlPanel = ({
  selectedSignal,
  signalNames,
  onChangeColor,
}: SignalControlPanelProps) => {
  if (selectedSignal === null) {
    return (
      <div className="panel-gradient rounded-xl border border-panel-border p-6">
        <div className="text-center text-muted-foreground">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-secondary/50 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-muted-foreground/50"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
              />
            </svg>
          </div>
          <p className="text-sm">Select a traffic signal to control</p>
        </div>
      </div>
    );
  }

  return (
    <div className="panel-gradient rounded-xl border border-panel-border p-6 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
        <h3 className="font-semibold">
          Controlling: <span className="text-primary">{signalNames[selectedSignal]}</span>
        </h3>
      </div>

      <p className="text-sm text-muted-foreground mb-4">Set signal state:</p>

      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => onChangeColor("green")}
          className={cn(
            "flex flex-col items-center gap-2 p-4 rounded-lg transition-all",
            "bg-signal-green/10 hover:bg-signal-green/20 border border-signal-green/30",
            "hover:border-signal-green hover:shadow-lg hover:shadow-signal-green/20"
          )}
        >
          <div className="w-10 h-10 rounded-full bg-signal-green signal-glow-green" />
          <span className="text-xs font-semibold text-signal-green uppercase tracking-wide">
            Green
          </span>
        </button>

        <button
          onClick={() => onChangeColor("yellow")}
          className={cn(
            "flex flex-col items-center gap-2 p-4 rounded-lg transition-all",
            "bg-signal-yellow/10 hover:bg-signal-yellow/20 border border-signal-yellow/30",
            "hover:border-signal-yellow hover:shadow-lg hover:shadow-signal-yellow/20"
          )}
        >
          <div className="w-10 h-10 rounded-full bg-signal-yellow signal-glow-yellow" />
          <span className="text-xs font-semibold text-signal-yellow uppercase tracking-wide">
            Yellow
          </span>
        </button>

        <button
          onClick={() => onChangeColor("red")}
          className={cn(
            "flex flex-col items-center gap-2 p-4 rounded-lg transition-all",
            "bg-signal-red/10 hover:bg-signal-red/20 border border-signal-red/30",
            "hover:border-signal-red hover:shadow-lg hover:shadow-signal-red/20"
          )}
        >
          <div className="w-10 h-10 rounded-full bg-signal-red signal-glow-red" />
          <span className="text-xs font-semibold text-signal-red uppercase tracking-wide">
            Red
          </span>
        </button>
      </div>
    </div>
  );
};

export default SignalControlPanel;
