import { Outlet } from "react-router-dom";
import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  useAiAvailability();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}
