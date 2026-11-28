import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { audio } from "../lib/audio";
import { NavBar } from "../components/NavBar";

export function RootLayout() {
  const { pathname } = useLocation();
  // Rooms pick their own track (lobby vs dungeon); everywhere else plays the menu theme.
  useEffect(() => {
    if (!pathname.startsWith("/room/")) audio.music("menu");
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}