import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CartProvider, useCart } from "../context/CartContext.jsx";
import { CartDrawer } from "../components/CartDrawer.jsx";
import { Navbar } from "../components/Navbar.jsx";

const sampleEvent = {
  id: 1,
  eventCode: "CON-1",
  name: "Midnight Rock Fest",
  venue: "Mumbai Dome",
  category: "concert",
  startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 150000,
  seatsAvailable: 4,
};

function CartHarness() {
  const { items, totalTickets, addToCart, updateQuantity, removeFromCart, clearCart } = useCart();
  return (
    <div>
      <span data-testid="total-tickets">{totalTickets}</span>
      <span data-testid="item-count">{items.length}</span>
      <button onClick={() => addToCart(sampleEvent, 2)}>Add 2</button>
      <button onClick={() => addToCart(sampleEvent, 3)}>Add 3</button>
      <button onClick={() => updateQuantity(1, 0)}>Set 0</button>
      <button onClick={() => removeFromCart(1)}>Remove</button>
      <button onClick={clearCart}>Clear</button>
    </div>
  );
}

describe("CartContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("merges duplicate event items, clamps to seatsAvailable, and persists per user", () => {
    const { rerender } = render(
      <CartProvider user={{ id: 42, role: "USER" }}>
        <CartHarness />
      </CartProvider>
    );

    fireEvent.click(screen.getByText("Add 2"));
    expect(screen.getByTestId("total-tickets")).toHaveTextContent("2");

    // Adding 3 more merges and clamps at seatsAvailable (4)
    fireEvent.click(screen.getByText("Add 3"));
    expect(screen.getByTestId("item-count")).toHaveTextContent("1");
    expect(screen.getByTestId("total-tickets")).toHaveTextContent("4");

    // Persists in localStorage for user 42
    expect(localStorage.getItem("encore_cart_42")).toContain("Midnight Rock Fest");

    // Clears in-memory state when logged out (user = null)
    rerender(
      <CartProvider user={null}>
        <CartHarness />
      </CartProvider>
    );
    expect(screen.getByTestId("total-tickets")).toHaveTextContent("0");
  });
});

describe("CartDrawer", () => {
  it("renders friendly empty state when cart has no items", () => {
    render(
      <MemoryRouter>
        <CartDrawer
          isOpen={true}
          onClose={vi.fn()}
          items={[]}
          onUpdateQuantity={vi.fn()}
          onRemove={vi.fn()}
          onCheckout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/empty as an off-night stadium/i)).toBeInTheDocument();
  });

  it("renders themed mini ticket rows, quantity controls, subtotal, and Proceed to Checkout", () => {
    const onCheckout = vi.fn();
    render(
      <MemoryRouter>
        <CartDrawer
          isOpen={true}
          onClose={vi.fn()}
          items={[{ event: sampleEvent, tickets: 2 }]}
          onUpdateQuantity={vi.fn()}
          onRemove={vi.fn()}
          onCheckout={onCheckout}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("Midnight Rock Fest")).toBeInTheDocument();
    expect(screen.getAllByText(/3,000/).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /proceed to checkout/i }));
    expect(onCheckout).toHaveBeenCalledTimes(1);
  });
});

describe("Navbar cart button", () => {
  it("renders the Cart button with total ticket badge count", () => {
    render(
      <MemoryRouter>
        <Navbar
          user={{ id: 1, name: "Priya", role: "USER" }}
          onLogout={vi.fn()}
          theme="light"
          onToggleTheme={vi.fn()}
          cartCount={3}
          onOpenCart={vi.fn()}
        />
      </MemoryRouter>
    );

    const cartBtn = screen.getByRole("button", { name: /open cart/i });
    expect(cartBtn).toBeInTheDocument();
    expect(cartBtn).toHaveTextContent("3");
  });
});
