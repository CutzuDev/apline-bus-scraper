import { Button } from "@/components/ui/button";

interface DirectionToggleProps {
  selected: "dus" | "intors";
  onChange: (dir: "dus" | "intors") => void;
  labelId: string;
}

export function DirectionToggle({ selected, onChange, labelId }: DirectionToggleProps) {
  return (
    <div role="group" aria-labelledby={labelId} className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
      {(["dus", "intors"] as const).map((dir) => (
        <Button
          key={dir}
          type="button"
          variant={selected === dir ? "default" : "ghost"}
          aria-pressed={selected === dir}
          onClick={() => onChange(dir)}
        >
          {dir === "dus" ? "Dus" : "Intors"}
        </Button>
      ))}
    </div>
  );
}
