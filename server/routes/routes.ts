import { getUser, updateUser } from "../lib/store";
import type { Route } from "../lib/types";
import { routesForDate } from "../lib/time";

function getUserParam(url: URL): string | null {
  return url.searchParams.get("user");
}

export async function handleRoutes(req: Request, url: URL): Promise<Response | null> {
  const method = req.method;

  if (url.pathname === "/api/routes" && method === "GET") {
    const userName = getUserParam(url);
    if (!userName) {
      return Response.json({ message: "Parametrul ?user= este obligatoriu" }, { status: 400 });
    }

    const user = await getUser(userName);
    if (!user) {
      return Response.json({ message: "Utilizatorul nu a fost gasit" }, { status: 404 });
    }

    return Response.json(routesForDate(user.routes));
  }

  if (url.pathname === "/api/routes" && method === "POST") {
    const userName = getUserParam(url);
    if (!userName) {
      return Response.json({ message: "Parametrul ?user= este obligatoriu" }, { status: 400 });
    }

    const newRoute = await req.json() as Route;
    const result = await updateUser(userName, (user) => {
      if (user.routes.some((r) => r.id === newRoute.id)) return false;

      user.routes.push(newRoute);
      return true;
    });

    if (result === "missing") {
      return Response.json({ message: "Utilizatorul nu a fost gasit" }, { status: 404 });
    }
    if (result === "unchanged") {
      return Response.json({ message: "Ruta cu acest ID exista deja" }, { status: 400 });
    }

    return Response.json({ success: true }, { status: 201 });
  }

  if (url.pathname === "/api/routes/reorder" && method === "PATCH") {
    const userName = getUserParam(url);
    if (!userName) {
      return Response.json({ message: "Parametrul ?user= este obligatoriu" }, { status: 400 });
    }

    const { ids } = await req.json() as { ids: string[] };
    const result = await updateUser(userName, (user) => {
      const routeMap = new Map(user.routes.map((route) => [route.id, route]));
      user.routes = ids.map((id) => routeMap.get(id)).filter((route) => route !== undefined);
      return true;
    });

    if (result === "missing") {
      return Response.json({ message: "Utilizatorul nu a fost gasit" }, { status: 404 });
    }

    return Response.json({ success: true });
  }

  if (url.pathname.startsWith("/api/routes/") && method === "DELETE") {
    const userName = getUserParam(url);
    if (!userName) {
      return Response.json({ message: "Parametrul ?user= este obligatoriu" }, { status: 400 });
    }

    const id = url.pathname.split("/api/routes/")[1];
    const result = await updateUser(userName, (user) => {
      user.routes = user.routes.filter((r) => r.id !== id);
      return true;
    });

    if (result === "missing") {
      return Response.json({ message: "Utilizatorul nu a fost gasit" }, { status: 404 });
    }

    return Response.json({ success: true });
  }

  return null;
}
