import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { getNextBus } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { getBusTimesForDate, type TimetableCache } from "../../shared/timetable";

interface TimeGridProps {
  timetable: TimetableCache;
}

export function TimeGrid({ timetable }: TimeGridProps) {
  const date = useOutletContext<Date>();
  const busTimes = getBusTimesForDate(timetable, date);
  const [expanded, setExpanded] = useState(false);

  if (!busTimes?.length) {
    return (
      <div className="py-10 text-center">
        <p className="text-muted-foreground text-sm">
          {busTimes ? "Nu circula autobuze astazi." : 'Nu sunt date. Apasa "Reincarca" pentru a scana.'}
        </p>
      </div>
    );
  }

  const { index: nextIndex } = getNextBus(busTimes, date);

  // Collapsed: show next bus + 3 upcoming (4 total from nextIndex)
  const startIndex = nextIndex === -1 ? 0 : nextIndex;
  const visibleTimes = expanded ? busTimes : busTimes.slice(startIndex, startIndex + 4);
  const hiddenCount = busTimes.length - (startIndex + 4);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        {visibleTimes.map((time, i) => {
          const realIndex = expanded ? i : startIndex + i;
          return (
            <div
              key={`${time}-${realIndex}`}
              aria-current={realIndex === nextIndex ? "time" : undefined}
              className={cn(
                "flex h-9 items-center justify-center rounded-md px-1 text-sm font-semibold tabular-nums",
                realIndex === nextIndex
                  ? "bg-primary text-primary-foreground"
                  : realIndex < nextIndex || nextIndex === -1
                  ? "bg-muted/65 text-muted-foreground"
                  : "bg-muted/65 text-foreground"
              )}
            >
              {time}
            </div>
          );
        })}
      </div>

      {(expanded || hiddenCount > 0) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="w-full font-medium text-muted-foreground"
        >
          {expanded ? "Restrange" : `+ ${hiddenCount} ${hiddenCount === 1 ? "plecare" : "plecări"}`}
        </Button>
      )}
    </div>
  );
}
