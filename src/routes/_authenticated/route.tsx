import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { normalizeRoomSlug } from "@/lib/room-utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      if (typeof window !== "undefined" && window.location.pathname === "/player") {
        const params = new URLSearchParams(window.location.search);
        const invited = normalizeRoomSlug(params.get("room") || "");
        if (invited) try { sessionStorage.setItem("junto-pending-room", invited); } catch { /* storage disabled */ }
      }
      throw redirect({ to: "/auth" });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
