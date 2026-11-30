import { useCallback, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useRoutes } from "@/hooks/useRoutes";
import { useBusTimes } from "@/hooks/useBusTimes";
import { TimeGrid } from "@/components/TimeGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimestamp } from "@/lib/time";
import { RouteMap } from "@/components/RouteMap";
import type { TimetableCache } from "../../shared/timetable";

export function RoutePage() {
  const { routeId } = useParams<{ routeId: string }>();
  const navigate = useNavigate();
  const { routes, loading: routesLoading, deleteRoute, refetch: refetchRoutes } = useRoutes();
  const { refetch, loading: scraping, error } = useBusTimes(routeId!);

  const route = routes.find((r) => r.id === routeId);
  const [lastRefresh, setLastRefresh] = useState<(TimetableCache & { routeId: string; cacheTimestamp: number }) | null>(null);
  const timetable = lastRefresh && lastRefresh.routeId === route?.id &&
    lastRefresh.cacheTimestamp > (route.cacheTimestamp ?? 0) ? lastRefresh : route;

  const handleRefetch = useCallback(async () => {
    if (!routeId) return;
    const result = await refetch();
    if (!result) return;

    setLastRefresh({ routeId, cachedSchedule: result.schedule, cachedBusTimes: result.busTimes, cacheTimestamp: result.timestamp });
    await refetchRoutes();
  }, [refetch, refetchRoutes, routeId]);

  const handleDelete = useCallback(async () => {
    if (!confirm("Sigur vrei sa stergi aceasta ruta?")) return;
    await deleteRoute(routeId!);
    navigate("/");
  }, [deleteRoute, routeId, navigate]);

  if (routesLoading) {
    return <Skeleton className="h-64 w-full rounded-xl bg-card" />;
  }

  if (!route) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground mb-4">Ruta nu a fost gasita.</p>
        <Button variant="outline" onClick={() => navigate("/")}>Inapoi acasa</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header card */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="min-w-10 justify-center">{route.routeNumber.toUpperCase()}</Badge>
            <Badge variant="secondary" className="min-w-14 justify-center">
              {route.direction === "dus" ? "Dus" : "Intors"}
            </Badge>
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-black leading-tight tracking-tight">{route.stationName}</h1>
            {route.directionFrom && route.directionTo && (
              <p className="text-sm text-muted-foreground">
                {route.directionFrom} → {route.directionTo}
              </p>
            )}
          </div>
          {timetable?.cacheTimestamp && (
            <p className="text-xs text-muted-foreground">
              Actualizat: {formatTimestamp(timetable.cacheTimestamp)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:w-80">
          <Button onClick={handleRefetch} disabled={scraping} className="min-w-0 px-2">
            {scraping ? "Scanare…" : "Reincarca"}
          </Button>
          <Button variant="outline" onClick={() => navigate("/")} className="min-w-0 px-2">
            Inapoi
          </Button>
          <Button variant="destructive" onClick={handleDelete} className="min-w-0 px-2">
            Sterge
          </Button>
        </div>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </Card>

      {/* Timetable */}
      <Card className="p-4 sm:p-5">
        <TimeGrid timetable={timetable ?? route} />
      </Card>

      {/* Map */}
      <Card className="p-4 sm:p-5">
        <RouteMap
          key={route.id}
          routeNumber={route.routeNumber}
          direction={route.direction}
          stationName={route.stationName}
          directionFrom={route.directionFrom}
          directionTo={route.directionTo}
        />
      </Card>

      {/* Siri endpoint */}
      <Card className="bg-muted/50 p-3">
        <p className="text-xs text-muted-foreground font-mono text-center break-all">
          GET /api/next-bus/{route.id}
        </p>
      </Card>
    </div>
  );
}
