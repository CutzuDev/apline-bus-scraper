import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useScrapeLine } from "@/hooks/useScrapeLine";
import { useRoutes } from "@/hooks/useRoutes";
import { DirectionToggle } from "@/components/DirectionToggle";
import { StationPicker } from "@/components/StationPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Route } from "@/lib/api";

export function AddLinePage() {
  const navigate = useNavigate();
  const { scrape, metadataDus, metadataIntors, loading: scraping, error: scrapeError } = useScrapeLine();
  const { addRoute } = useRoutes();

  const [routeNumber, setRouteNumber] = useState("");
  const [direction, setDirection] = useState<"dus" | "intors">("dus");
  const [selectedStation, setSelectedStation] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentMetadata = direction === "intors" ? metadataIntors : metadataDus;

  async function handleScrape(e: React.FormEvent) {
    e.preventDefault();
    if (!routeNumber.trim()) return;
    setSelectedStation(null);
    await scrape(routeNumber.trim().toLowerCase());
  }

  async function handleAddRoute() {
    if (selectedStation === null || !currentMetadata) return;

    const station = currentMetadata.stations[selectedStation];
    const num = routeNumber.trim().toLowerCase();
    const linkMatch = station.link.match(/line_[^_]+_(\d+)_cl/);
    const stationSlug = linkMatch ? linkMatch[1] : String(selectedStation + 1);

    const newRoute: Route = {
      id: `${num}-${stationSlug}-${direction}`,
      routeNumber: num,
      direction,
      stationName: station.name,
      stationSlug,
      url: station.link,
      directionFrom: currentMetadata.stations[0]?.name,
      directionTo: currentMetadata.stations[currentMetadata.stations.length - 1]?.name,
    };

    setAdding(true);
    setError(null);
    try {
      await addRoute(newRoute);
      navigate("/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare la adaugarea rutei");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black tracking-tight">Adauga linie noua</h1>

      {/* Step 1 */}
      <Card className="space-y-3 p-4 sm:p-5">
        <label htmlFor="line-number" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Pasul 1 — Numarul liniei
        </label>
        <form onSubmit={handleScrape} className="flex items-center gap-2">
          <Input
            id="line-number"
            className="min-w-0"
            placeholder="ex: 23b, 5, 12"
            value={routeNumber}
            onChange={(e) => setRouteNumber(e.target.value)}
            disabled={scraping}
          />
          <Button type="submit" className="w-28 shrink-0" disabled={scraping || !routeNumber.trim()}>
            {scraping ? "Scanare…" : "Scaneaza"}
          </Button>
        </form>
        {scrapeError && <p className="text-sm text-destructive">{scrapeError}</p>}
      </Card>

      {/* Step 2 */}
      {metadataDus && (
        <Card className="space-y-4 p-4 sm:p-5">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Pasul 2 — Directie si statie
            </p>
            <p className="font-bold text-foreground">{metadataDus.lineName}</p>
          </div>

          <div className="space-y-2">
            <p id="line-direction-label" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Directie
            </p>
            <DirectionToggle
              labelId="line-direction-label"
              selected={direction}
              onChange={(dir) => {
                setDirection(dir);
                setSelectedStation(null);
              }}
            />
          </div>

          {currentMetadata && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <p id="line-station-label" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Statie ({currentMetadata.stations.length})
                </p>
                {currentMetadata.stations.length > 0 && (
                  <div className="flex max-w-full flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" className="max-w-full">
                      <span className="truncate">{currentMetadata.stations[0].name}</span>
                    </Badge>
                    <span>→</span>
                    <Badge variant="outline" className="max-w-full">
                      <span className="truncate">{currentMetadata.stations[currentMetadata.stations.length - 1].name}</span>
                    </Badge>
                  </div>
                )}
              </div>
              <StationPicker
                labelId="line-station-label"
                stations={currentMetadata.stations}
                selectedIndex={selectedStation}
                onSelect={setSelectedStation}
              />
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button
            onClick={handleAddRoute}
            disabled={selectedStation === null || adding}
            className="w-full"
          >
            {adding ? "Se adauga..." : "Adauga ruta"}
          </Button>
        </Card>
      )}
    </div>
  );
}
