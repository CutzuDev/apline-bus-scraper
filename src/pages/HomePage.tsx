import { useRoutes } from "@/hooks/useRoutes";
import { RouteCard } from "@/components/RouteCard";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";

export function HomePage() {
  const { routes, loading } = useRoutes();

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <Card className="space-y-3 p-6 text-center sm:p-8">
        <h1 className="text-lg font-bold tracking-tight">Nicio ruta configurata</h1>
        <Link to="/dashboard" className={buttonVariants()}>
          Mergi la Dashboard
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {routes.map((route) => (
        <RouteCard key={route.id} route={route} />
      ))}
    </div>
  );
}
