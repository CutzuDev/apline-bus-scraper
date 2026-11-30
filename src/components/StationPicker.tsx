import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { StationData } from "@/lib/api";

interface StationPickerProps {
  stations: StationData[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  labelId: string;
}

export function StationPicker({ stations, selectedIndex, onSelect, labelId }: StationPickerProps) {
  return (
    <div role="group" aria-labelledby={labelId} className="max-h-80 space-y-2 overflow-y-auto p-0.5">
      {stations.map((station, i) => (
        <Button
          key={`${station.route}-${i}`}
          type="button"
          variant="outline"
          aria-pressed={selectedIndex === i}
          onClick={() => onSelect(i)}
          className={cn(
            "h-auto min-h-9 w-full justify-start whitespace-normal px-3 py-2 text-left font-medium",
            selectedIndex === i && "border-primary bg-primary/15"
          )}
        >
          {station.name}
        </Button>
      ))}
    </div>
  );
}
