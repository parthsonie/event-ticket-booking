import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider, useCart } from "./context/CartContext.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { Footer } from "./components/Footer.jsx";
import { CartDrawer } from "./components/CartDrawer.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { EventsPage } from "./pages/EventsPage.jsx";
import { MyBookingsPage } from "./pages/MyBookingsPage.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { CheckoutPage } from "./pages/CheckoutPage.jsx";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage.jsx";
import { DevCardsPage } from "./pages/DevCardsPage.jsx";

function AppContent() {
  const { user, logout } = useAuth();
  const { items, totalTickets, updateQuantity, removeFromCart } = useCart();
  const [theme, setTheme] = useState("light");
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isDevPreview = import.meta.env.DEV && location.pathname === "/dev/cards";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper-50 text-ink-950 dark:bg-ink-950 dark:text-paper-50 transition-colors">
      <Navbar
        user={user}
        onLogout={logout}
        theme={theme}
        onToggleTheme={toggleTheme}
        cartCount={totalTickets}
        onOpenCart={() => setCartOpen(true)}
      />

      <div className="flex-1">
        {isDevPreview ? (
          <DevCardsPage />
        ) : !user ? (
          <AuthPage />
        ) : (
          <Routes>
            <Route path="/" element={<EventsPage onOpenCart={() => setCartOpen(true)} />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route
              path="/admin"
              element={user.role === "ADMIN" ? <AdminPage /> : <Navigate to="/" replace />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </div>

      {user && <Footer user={user} />}

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={items}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onCheckout={() => {
          setCartOpen(false);
          navigate("/checkout");
        }}
      />
    </div>
  );
}

function AppShell() {
  const { user } = useAuth();
  return (
    <CartProvider user={user}>
      <AppContent />
    </CartProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
