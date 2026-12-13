import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { Footer } from "./components/Footer.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { EventsPage } from "./pages/EventsPage.jsx";
import { MyBookingsPage } from "./pages/MyBookingsPage.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { DevCardsPage } from "./pages/DevCardsPage.jsx";

function AppShell() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState("light");
  const location = useLocation();
  const isDevPreview = import.meta.env.DEV && location.pathname === "/dev/cards";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper-50 text-ink-950 dark:bg-ink-950 dark:text-paper-50 transition-colors">
      <Navbar user={user} onLogout={logout} theme={theme} onToggleTheme={toggleTheme} />

      <div className="flex-1">
        {isDevPreview ? (
          <DevCardsPage />
        ) : !user ? (
          <AuthPage />
        ) : (
          <Routes>
            <Route path="/" element={<EventsPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route
              path="/admin"
              element={user.role === "ADMIN" ? <AdminPage /> : <Navigate to="/" replace />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </div>

      {user && <Footer user={user} />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
