import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/useUser";
import { useNavigate } from "react-router-dom";

export function UserSwitcher() {
  const { currentUser, logout } = useUser();
  const navigate = useNavigate();

  if (!currentUser) return null;

  return (
    <div className="ml-auto flex min-w-0 items-center gap-2">
      <span className="hidden max-w-32 truncate text-sm text-muted-foreground sm:block">{currentUser}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="px-2 text-xs font-medium text-muted-foreground hover:text-foreground sm:px-3 sm:text-sm"
        onClick={() => {
          logout();
          navigate("/login");
        }}
      >
        Schimba cont
      </Button>
    </div>
  );
}
