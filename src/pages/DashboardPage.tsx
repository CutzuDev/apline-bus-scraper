import { useState } from "react";
import { useRoutes } from "@/hooks/useRoutes";
import { RouteCard } from "@/components/RouteCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type Route } from "@/lib/api";

interface SortableRouteCardProps {
  route: Route;
  selecting: boolean;
  selected: boolean;
  onToggle: () => void;
}

function SortableRouteCard({ route, selecting, selected, onToggle }: SortableRouteCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: route.id, disabled: selecting });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <RouteCard
        route={route}
        dragHandleProps={selecting ? undefined : { ...attributes, ...listeners } as React.HTMLAttributes<HTMLButtonElement>}
        selecting={selecting}
        selected={selected}
        onToggle={onToggle}
      />
    </div>
  );
}

export function DashboardPage() {
  const { routes, loading, deleteRoute, reorderRoutes } = useRoutes();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = routes.findIndex(r => r.id === active.id);
      const newIndex = routes.findIndex(r => r.id === over.id);
      reorderRoutes(arrayMove(routes, oldIndex, newIndex));
    }
  }

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function enterSelecting() {
    setSelecting(true);
    setSelected(new Set());
  }

  function cancelSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  async function confirmDelete() {
    if (selected.size === 0) {
      cancelSelecting();
      return;
    }
    setDeleting(true);
    for (const id of selected) {
      await deleteRoute(id);
    }
    setDeleting(false);
    setSelecting(false);
    setSelected(new Set());
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black tracking-tight">Dashboard</h1>
        <div className="grid auto-cols-fr grid-flow-col items-center gap-2">
          {selecting ? (
            <>
              <Button
                size="sm"
                variant="ghost"
                onClick={cancelSelecting}
                disabled={deleting}
              >
                Anuleaza
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleting || selected.size === 0}
              >
                {deleting
                  ? "Se sterge..."
                  : selected.size > 0
                  ? `Sterge (${selected.size})`
                  : "Sterge"}
              </Button>
            </>
          ) : (
            <>
              {routes.length > 0 && (
                <Button size="sm" variant="ghost" onClick={enterSelecting}>
                  Sterge
                </Button>
              )}
              <Link to="/add-line" className={buttonVariants({ size: "sm" })}>
                + Adauga linie
              </Link>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : routes.length === 0 ? (
        <Card className="space-y-3 p-6 text-center sm:p-8">
          <p className="text-sm text-muted-foreground">
            Nu ai nicio ruta salvata.
          </p>
          <Link to="/add-line" className={buttonVariants()}>
            Adauga prima ruta
          </Link>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={routes.map(r => r.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {routes.map((route) => (
                <SortableRouteCard
                  key={route.id}
                  route={route}
                  selecting={selecting}
                  selected={selected.has(route.id)}
                  onToggle={() => toggleSelect(route.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
