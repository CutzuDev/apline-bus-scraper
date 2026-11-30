import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { UserSwitcher } from "./UserSwitcher";
import { buttonVariants } from "@/components/ui/button";
import { useUser } from "@/hooks/useUser";
import { cn } from "@/lib/utils";

const navLinks = [
  { to: "/", label: "Acasa" },
  { to: "/dashboard", label: "Dashboard" },
];

export function Layout() {
  const { currentUser } = useUser();
  const { pathname } = useLocation();
  const [date, setDate] = useState(() => new Date());

  useEffect(() => {
    let timer: number;

    function updateDate() {
      window.clearTimeout(timer);
      const now = new Date();
      setDate(now);
      timer = window.setTimeout(updateDate, 60_000 - (now.getTime() % 60_000));
    }

    updateDate();
    document.addEventListener("visibilitychange", updateDate);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", updateDate);
    };
  }, []);

  return (
    <div className="min-h-screen">
      <header className="translucent-header sticky top-0 z-10 border-b border-border">
        <div className="mx-auto flex min-h-14 max-w-2xl flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-2 sm:gap-x-4 sm:px-6">
          <Link to="/" className="inline-flex h-9 shrink-0 items-center rounded-sm text-xl font-black tracking-tight text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text">
            RATBV
          </Link>
          {currentUser && (
            <nav aria-label="Navigare principala" className="flex items-center gap-1">
              {navLinks.map(({ to, label }) => {
                const active = pathname === to || (to === "/dashboard" && pathname === "/add-line");

                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={pathname === to ? "page" : undefined}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "px-2 text-xs font-medium sm:px-3 sm:text-sm",
                      active ? "bg-primary/15 text-primary-text" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}
          <UserSwitcher />
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-3 py-4 sm:px-6 sm:py-6">
        <Outlet context={date} />
      </main>
    </div>
  );
}
