import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AlertBannerProps {
  isActive: boolean;
  onDismiss: () => void;
}

const AlertBanner = ({ isActive, onDismiss }: AlertBannerProps) => {
  if (!isActive) return null;

  return (
    <div
      className={cn(
        "alert-pulse",
        "bg-alert-emergency/20 border-2 border-alert-emergency rounded-xl p-4",
        "animate-fade-in"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Ambulance Icon */}
          <div className="w-12 h-12 rounded-full bg-alert-emergency/30 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-alert-emergency"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>

          <div>
            <h3 className="text-lg font-bold text-alert-emergency flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-alert-emergency animate-ping" />
              EMERGENCY VEHICLE DETECTED
            </h3>
            <p className="text-sm text-muted-foreground">
              Ambulance detected in camera feed. Select a traffic signal to provide clear passage.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onDismiss}
          className="border-alert-emergency/50 text-alert-emergency hover:bg-alert-emergency/20"
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
};

export default AlertBanner;
