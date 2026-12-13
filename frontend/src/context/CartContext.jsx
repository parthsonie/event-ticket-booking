import { createContext, useContext, useEffect, useState } from "react";

const MAX_TICKETS_PER_EVENT = 10;
const CartContext = createContext(null);

function storageKeyFor(userId) {
  return `encore_cart_${userId}`;
}

function loadCart(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(storageKeyFor(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Manages the per-user ticket cart in React state + localStorage.
 * Clears in-memory state immediately when `user` logs out.
 */
export function CartProvider({ user, children }) {
  const userId = user?.id || null;
  const [items, setItems] = useState(() => loadCart(userId));

  useEffect(() => {
    setItems(loadCart(userId));
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    localStorage.setItem(storageKeyFor(userId), JSON.stringify(items));
  }, [userId, items]);

  function addToCart(event, tickets = 1) {
    const maxAllowed = Math.min(MAX_TICKETS_PER_EVENT, Math.max(0, event.seatsAvailable));
    if (maxAllowed < 1) return;

    setItems((prev) => {
      const existing = prev.find((i) => i.event.id === event.id);
      if (existing) {
        const clamped = Math.min(maxAllowed, existing.tickets + tickets);
        return prev.map((i) => (i.event.id === event.id ? { event, tickets: clamped } : i));
      }
      return [...prev, { event, tickets: Math.min(maxAllowed, Math.max(1, tickets)) }];
    });
  }

  function updateQuantity(eventId, nextQty) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.event.id !== eventId) return item;
        const maxAllowed = Math.min(MAX_TICKETS_PER_EVENT, Math.max(1, item.event.seatsAvailable));
        const clamped = Math.min(maxAllowed, Math.max(1, nextQty));
        return { ...item, tickets: clamped };
      })
    );
  }

  function removeFromCart(eventId) {
    setItems((prev) => prev.filter((item) => item.event.id !== eventId));
  }

  function clearCart() {
    setItems([]);
    if (userId) {
      localStorage.removeItem(storageKeyFor(userId));
    }
  }

  const totalTickets = items.reduce((sum, item) => sum + item.tickets, 0);
  const subtotal = items.reduce((sum, item) => sum + item.event.ticketPrice * item.tickets, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalTickets,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
