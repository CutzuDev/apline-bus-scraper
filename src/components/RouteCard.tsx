import { Link, useOutletContext } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { type Route } from "@/lib/api";
import { getNextBus } from "@/lib/time";
import { cn } from "@/lib/utils";
import { getBusTimesForDate } from "../../shared/timetable";

const cardAction = "flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text";

function GripIcon() {
  return (
    <svg className="size-4" viewBox="0 0 14 20" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="6" r="1.5" />
      <circle cx="10" cy="6" r="1.5" />
      <circle cx="4" cy="10" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="4" cy="14" r="1.5" />
      <circle cx="10" cy="14" r="1.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="size-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="2,6 5,9 10,3" />
    </svg>
  );
}

interface RouteCardProps {
  route: Route;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  selecting?: boolean;
  selected?: boolean;
  onToggle?: () => void;
}

export function RouteCard({ route, dragHandleProps, selecting, selected, onToggle }: RouteCardProps) {
  const date = useOutletContext<Date>();
  const busTimes = getBusTimesForDate(route, date);
  const nextBus = busTimes ? getNextBus(busTimes, date) : null;

  const info = (
    <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <Badge className="min-w-10 justify-center">{route.routeNumber.toUpperCase()}</Badge>
          <Badge variant="secondary" className="min-w-14 justify-center">
            {route.direction === "dus" ? "Dus" : "Intors"}
          </Badge>
        </span>
        <span className="truncate text-sm font-semibold text-card-foreground">{route.stationName}</span>
        {route.directionFrom && route.directionTo && (
          <span className="truncate text-xs text-muted-foreground">
            {route.directionFrom} → {route.directionTo}
          </span>
        )}
      </span>

      <span className="shrink-0 text-right text-xs text-muted-foreground">
        {nextBus?.next ? (
          <>
            <span className="block text-xl font-black tabular-nums text-primary-text sm:text-2xl">{nextBus.next}</span>
            <span>in {nextBus.inMinutes} min</span>
          </>
        ) : busTimes ? (
          "Niciun autobuz"
        ) : (
          "Fara date"
        )}
      </span>
    </span>
  );

  return (
    <Card className={cn("flex min-h-24 items-center gap-2 p-3 transition-colors hover:bg-muted/40", selected && "border-destructive/60 bg-destructive/5 hover:bg-destructive/10")}>
      {selecting ? (
        <button type="button" aria-pressed={Boolean(selected)} onClick={onToggle} className={cardAction}>
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center">
            <span className={cn("grid size-4 place-items-center rounded-sm border border-input", selected && "border-destructive bg-destructive text-destructive-foreground")}>
              {selected && <CheckIcon />}
            </span>
          </span>
          {info}
        </button>
      ) : (
        <>
          {dragHandleProps && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              {...dragHandleProps}
              className="touch-none cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
              aria-label="Reordoneaza"
            >
              <GripIcon />
            </Button>
          )}
          <Link to={`/route/${route.id}`} className={cardAction}>
            {info}
          </Link>
        </>
      )}
    </Card>
  );
}
