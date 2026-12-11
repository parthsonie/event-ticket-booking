import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookingWalletCard } from "../components/BookingWalletCard.jsx";
import { Navbar } from "../components/Navbar.jsx";

describe("BookingWalletCard (My Bookings)", () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  it("shows Cancel button for future CONFIRMED booking and requires confirmation", () => {
    const onCancel = vi.fn();
    const booking = {
      id: 10,
      tickets: 2,
      totalPrice: 300000,
      status: "CONFIRMED",
      bookedAt: new Date().toISOString(),
      event: {
        id: 1,
        eventCode: "CON-1",
        name: "Indie Rock Night",
        venue: "Mumbai Club",
        category: "concert",
        startsAt: futureDate,
      },
    };

    render(<BookingWalletCard booking={booking} onCancel={onCancel} />);

    // First click asks for confirmation (never one-click cancel)
    fireEvent.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /confirm cancel/i }));
    expect(onCancel).toHaveBeenCalledWith(10);
  });

  it("hides Cancel button and shows VOID stamp for CANCELLED booking", () => {
    const booking = {
      id: 11,
      tickets: 1,
      totalPrice: 150000,
      status: "CANCELLED",
      bookedAt: new Date().toISOString(),
      event: {
        id: 1,
        eventCode: "CON-1",
        name: "Indie Rock Night",
        venue: "Mumbai Club",
        category: "concert",
        startsAt: futureDate,
      },
    };

    render(<BookingWalletCard booking={booking} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.getByText("VOID")).toBeInTheDocument();
  });

  it("hides Cancel button when the event has already started", () => {
    const booking = {
      id: 12,
      tickets: 1,
      totalPrice: 150000,
      status: "CONFIRMED",
      bookedAt: new Date().toISOString(),
      event: {
        id: 2,
        eventCode: "OLD-1",
        name: "Started Show",
        venue: "Old Hall",
        category: "theatre",
        startsAt: pastDate,
      },
    };

    render(<BookingWalletCard booking={booking} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});

describe("Navbar role-based visibility", () => {
  it("hides Admin link for regular USER and shows it for ADMIN", () => {
    const { rerender } = render(
      <MemoryRouter>
        <Navbar user={{ name: "Priya", role: "USER" }} onLogout={vi.fn()} theme="light" onToggleTheme={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.queryByRole("link", { name: /admin/i })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <Navbar user={{ name: "Admin", role: "ADMIN" }} onLogout={vi.fn()} theme="light" onToggleTheme={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /admin/i })).toBeInTheDocument();
  });
});
